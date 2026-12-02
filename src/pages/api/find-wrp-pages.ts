import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import cards from '../../../data/og-pages.json';
import { getLocalizedBlogPosts, getLocalizedServices, getBaseSlug } from '@/i18n/content';
import { cleanSearchTerms, indexedPath, matchingServices, rankByWords, type PageMatch } from '@/lib/wrp-page-search';

export const POST: APIRoute = async ({ request, url }) => {
  const reply = (pages: PageMatch[], source: string, status = 200) =>
    Response.json({ pages, source }, { status, headers: { 'Cache-Control': 'no-store' } });
  if (request.headers.get('origin') !== url.origin || !request.headers.get('content-type')?.startsWith('application/json')) return reply([], '', 403);
  if (Number(request.headers.get('content-length')) > 1024) return reply([], '', 413);
  const text = await request.text();
  if (text.length > 1024) return reply([], '', 413);
  let input;
  try { input = JSON.parse(text); } catch { return reply([], '', 400); }
  if (!input || typeof input.query !== 'string' || !['en','ar'].includes(input.locale)) return reply([], '', 400);
  const query = cleanSearchTerms(input.query);
  if (query.length < 2) return reply([], 'empty');
  const quota = await env.ASK_LIMIT.limit({ key: 'pages:' + (request.headers.get('CF-Connecting-IP') ?? 'local') });
  if (!quota.success) return reply([], '', 429);
  const locale = input.locale as 'en' | 'ar';
  const prefix = locale === 'ar' ? '/ar' : '';
  const [services, posts] = await Promise.all([getLocalizedServices(locale), getLocalizedBlogPosts(locale)]);
  const servicePages = services.map(s => ({
    href: prefix + '/services/' + getBaseSlug(s.id) + '/',
    title: s.data.title,
    thumbnail: s.data.mainImage && s.data.mainImageWidths?.length
      ? s.data.mainImage + '-' + Math.min(...s.data.mainImageWidths) + 'w.webp' : undefined,
  }));
  const direct = matchingServices(servicePages, query);
  if (direct.length) return reply(direct.slice(0, 3), 'catalogue');
  const pages: PageMatch[] = [
    ...servicePages,
    ...posts.map(p => ({ href: prefix + '/blog/' + getBaseSlug(p.id) + '/', title: p.data.title })),
    ...Object.entries(cards).filter(([key]) => !['site','credits','privacy','terms'].includes(key)).map(([key, card]) => ({ href: prefix + '/' + key + '/', title: card[locale] })),
  ];
  const byPath = new Map(pages.map(page => [page.href, page]));
  const ranked = new Set<PageMatch>();
  try {
    const result = await env.WRP_SEARCH.search({ messages: [{ role: 'user', content: query }],
      ai_search_options: { query_rewrite: { enabled: false }, reranking: { enabled: false }, retrieval: { max_num_results: 12, match_threshold: 0.45 } } });
    for (const chunk of result.chunks) {
      const page = byPath.get(indexedPath(chunk.item.key, locale === 'ar') ?? '');
      if (page) ranked.add(page);
    }
  } catch { /* The local page catalogue also covers a temporary search outage. */ }
  const source = ranked.size ? 'ai-search' : 'catalogue';
  for (const page of rankByWords(pages, query)) ranked.add(page);
  return reply([...ranked].slice(0, 3), source);
};
