import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { env } from 'cloudflare:workers';
import { buildCatalog } from '@/designs/studio/quote/catalog';
import { bodyForModel } from '@/designs/studio/quote/models';
import { bodyTypes } from '@/designs/studio/quote/panels';
import { catalogueReply, vehicleQuestions } from '@/lib/ask-wrp-fallback';
import { findExcerpt } from '@/lib/ask-wrp-excerpt';
import { askServices, washReviewNotes, type AskReply } from '@/lib/ask-wrp';

const message = z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(1600) });
const input = z.object({
  locale: z.enum(['en', 'ar']),
  service: z.enum(askServices),
  topic: z.string().regex(/^[a-z-]{0,80}$/).optional(),
  messages: z.array(message).min(1).max(9),
});
const priceKeys = ['level1', 'level2', 'level3', 'interior'] as const;
const decision = z.object({
  answer: z.string().trim().min(1).max(1600),
  // Some models put a price alongside the row id. Only catalogue ids are used.
  prices: z.array(z.union([z.string(), z.record(z.string(), z.unknown())])).max(8).default([])
    .transform(rows => priceKeys.filter(key => rows.some(row =>
      typeof row === 'string' ? row === key : Object.hasOwn(row, key)))),

  service: z.enum(askServices),
  review: z.boolean(),
  vehicle: z.string().max(120).default(''),
  notes: z.string().max(250).default(''),
});

function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
}

// Isolates remember an upstream throttle briefly; never cache a visitor’s conversation.
let retryGenerationAfter = 0;

export const POST: APIRoute = async ({ request, url }) => {
  if (request.headers.get('origin') !== url.origin) return json({}, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({}, 415);
  if (Number(request.headers.get('content-length')) > 24000) return json({}, 413);
  const raw = await request.text();
  if (raw.length > 24000) return json({}, 413);
  let parsed;
  try { parsed = input.safeParse(JSON.parse(raw)); } catch { return json({}, 400); }
  if (!parsed.success) return json({}, 400);
  const { service, locale, topic, messages } = parsed.data;
  if (messages.at(-1)?.role !== 'user' || messages.some((m, i) => m.role !== (i % 2 ? 'assistant' : 'user'))) return json({}, 400);

  try {
    const quota = await env.ASK_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
    if (!quota.success) return json({}, 429);
    const ar = locale === 'ar';
    const instruction = [
      'You are Ask WRP on a WRP Detailing Studio service page. Use WRP sources. Reply briefly in ' + (ar ? 'Arabic.' : 'English.'),
      'Answer about WRP services and projects from its indexed pages. Current page: ' + (topic || 'studio website') + '. Automated booking drafts support wash and interior cleaning only. For other services, inspections, damage assessment or live availability, offer the Ask the studio team button. Set review false for those requests. Never promise an appointment.',
      'Return ONLY a JSON object like {"answer":"short plain-text reply","prices":[],"review":false,"service":"' + service + '","vehicle":"","notes":""}. No markdown, URLs or text outside JSON.',
      'prices contains only string IDs. Example for a Level 2 and interior price comparison: ["level2","interior"]. No objects or amounts. Allowed IDs: level1, level2, level3, interior. For a general wash price question include all three levels. The app prints official prices; do not write amounts in answer. Patrol is an SUV.',
      'Set review true when the customer asks to book, wants a quote, accepts a previous offer to prepare an enquiry, or provides a vehicle after being asked for it for an enquiry. A pricing question, hypothetical, or refusal is not booking intent. Never say anything was sent or booked. Only WRP confirms availability.',
      'Set service to premium-car-wash or interior-deep-cleaning based on the customer’s choice. When unspecified use the current page. If choosing between both is necessary, ask which and set review false.',
      'vehicle must be the most recent vehicle the customer supplied, copied verbatim in its original language. Use an empty string if unknown. notes may be one short exact phrase copied from the customer about package or time; otherwise use an empty string. Never request contact details in chat.',
    ].join('\n');
    const local = catalogueReply(messages, service, locale);
    let source: AskReply['source'];
    async function search() {
      const result = await env.WRP_SEARCH.chatCompletions({
        messages: [{ role: 'system', content: instruction }, ...messages],
        ai_search_options: {
          cache: { enabled: false }, query_rewrite: { enabled: false },
          retrieval: { max_num_results: 4 }, reranking: { enabled: false },
        },
      });
      const content = result.choices[0]?.message.content?.trim() ?? '';
      return decision.parse(JSON.parse(content.replace(/^\x60\x60\x60(?:json)?\s*/i, '').replace(/\s*\x60\x60\x60$/, '')));
    }
    async function answerQuestion() {
      if (Date.now() >= retryGenerationAfter) {
        try { return await search(); }
        catch (error) {
          const message = error instanceof Error ? error.message : '';
          if (/rate.?limit|429|daily free allocation/i.test(message)) retryGenerationAfter = Date.now() + 60000;
          console.warn('ask_wrp_generation_unavailable', error instanceof Error ? error.name : 'UnknownError');
        }
      }
      if (local) return local;
      const question = messages[messages.length - 1].content;
      const previous = messages.at(-3)?.content;
      const query = previous && question.split(/\s+/).length < 8 ? previous + '\n' + question : question;
      const results = await env.WRP_SEARCH.search({
        query, ai_search_options: { query_rewrite: { enabled: false }, reranking: { enabled: false },
          retrieval: { max_num_results: 8, match_threshold: 0.48 } },
      });
      const excerpt = findExcerpt(results.chunks, query, locale);
      if (excerpt) source = { href: excerpt.href };
      return { answer: excerpt?.answer ?? (ar ? 'لم أجد إجابة واضحة في صفحات WRP. يمكن لفريق الاستوديو مساعدتك.' : 'I couldn’t find a clear answer in WRP’s published pages. The studio team can help.'),
        service, prices: [], review: false, vehicle: '', notes: '' };
    }
    const data = local?.review ? local : await answerQuestion();
    const userText = messages.filter(m => m.role === 'user').map(m => m.content.toLowerCase());
    const quoted = (s: string) => userText.some(t => t.includes(s.trim().toLowerCase())) ? s.trim() : '';
    const vehicle = quoted(data.vehicle);
    const prices: string[] = [];
    if (data.prices.length) {
      const catalog = await buildCatalog(locale);
      const fmt = (v: number) => new Intl.NumberFormat(ar ? 'ar-AE-u-nu-arab' : 'en-AE').format(v);
      // Match the quoted vehicle against the same body classes as the quote builder.
      const model = vehicle.replace(/باترول/g, 'Patrol').replace(/كامري/g, 'Camry').replace(/لاند كروزر/g, 'Land Cruiser');
      const body = bodyForModel(model);
      const priceClass = bodyTypes.find(type => type.id === body)?.priceClass;
      for (const row of data.prices) {
        if (row === 'interior') {
          const from = catalog.services.find(s => s.id === 'cleaning')?.from;
          if (from != null) prices.push(ar ? 'التنظيف العميق للمقصورة — ابتداءً من ' + fmt(from) + ' د.إ' : 'Interior deep cleaning — from AED ' + fmt(from));
        } else {
          const level = catalog.wash.levels.find(l => 'level' + l.level === row);
          if (!level) continue;
          if (priceClass) {
            prices.push(ar
              ? vehicle + ' — المستوى ' + fmt(level.level) + ' — ' + fmt(level[priceClass]) + ' د.إ'
              : vehicle + ' — Level ' + level.level + ' — AED ' + fmt(level[priceClass]));
          } else prices.push(ar
            ? 'المستوى ' + fmt(level.level) + ' — سيدان ' + fmt(level.sedan) + ' د.إ · دفع رباعي ' + fmt(level.suv) + ' د.إ'
            : 'Level ' + level.level + ' — sedan AED ' + fmt(level.sedan) + ' · SUV AED ' + fmt(level.suv));
        }
      }
    }
    let answer = data.answer;
    if (/(?:\bAED\b|درهم|د\.?إ)/i.test(answer)) {
      answer = prices.length
        ? (ar ? 'هذه الأسعار من قائمة WRP.' : 'Here are the prices from WRP’s service catalogue.')
        : (ar ? 'يمكن للاستوديو تأكيد السعر عند مراجعة طلبك.' : 'The studio can confirm the price when it reviews your enquiry.');
    }
    const vehicleQuestion = vehicleQuestions[locale];
    if (data.review) {
      answer = vehicle
        ? (ar ? 'طلبك جاهز للمراجعة.' : 'Your enquiry is ready to review.')
        : vehicleQuestion;
    }
    const review = data.review && Boolean(vehicle);
    const detail = quoted(data.notes);
    let notes = detail;
    if (review && data.service === 'premium-car-wash') {
      const latest = messages[messages.length - 1].content;
      const previousRequest = messages.at(-3)?.content;
      const respondingWithVehicle = messages.at(-2)?.content.startsWith(vehicleQuestion);
      const packageRequest = respondingWithVehicle && previousRequest && !/level|مستوى/i.test(latest)
        ? previousRequest : latest;
      notes = washReviewNotes(packageRequest, detail);
    }
    return json({ answer, source, prices, vehicle, review, notes, service: data.service } satisfies AskReply);
  } catch (error) {
    console.error('ask_wrp_unavailable', error instanceof Error ? error.name : 'UnknownError');
    return json({}, 503);
  }
};
