export const askServices = ['premium-car-wash', 'interior-deep-cleaning'] as const;
export type AskService = typeof askServices[number];
export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export interface AskReply {
  answer: string;
  source?: { href: string };
  prices: string[];
  service: AskService;
  vehicle: string;
  notes: string;
  review: boolean;
}

export function isAskService(value: unknown): value is AskService {
  return askServices.some(slug => slug === value);
}

/** Route direct requests for a person or the studio's number before querying AI Search. */
export function wantsStudioContact(request: string): boolean {
  const text = request.toLowerCase().replace(/[’‘]/g, "'").replace(/[أإآ]/g, 'ا').replace(/[\u064B-\u065F\u0670ـ]/g, '');
  if (/\b(?:not|don't|dont|never|no need to)\s+(?:(?:want|need) to )?(?:call|contact|message|talk|speak|get in touch)|\bwithout (?:a |my )?(?:phone|contact) number|(?:لا (?:اريد|اود|احتاج|تتصل|تتواصل)|ما (?:ابغى|ابي)|بدون تواصل)/u.test(text)) return false;
  const contactTeam = /\b(?:speak (?:with|to)|talk (?:with|to)|connect me (?:with|to)|contact|reach|get in touch with|call|message|whatsapp)\s+(?:(?:the|a|an|your|studio|real|live|support)\s+)*(?:team|studio|person|human|someone|agent|wrp|you)\b/;
  const contactNumber = /\b(?:call me|have someone call|how (?:can|do) i get in touch|(?:want|need) (?:a |an )?(?:real person|human|agent)|(?:phone|mobile|whatsapp|contact|telephone) number|(?:what(?:'s| is)|share|give me|send me) (?:the |your )?(?:studio(?:'s)? )?whatsapp)\b/;
  const contactTeamAr = /(?:التواصل|اتواصل|تواصل|اتكلم|اكلم|احكي|التحدث|اتحدث|اوصلني|حولني|اتصل)\s+(?:(?:مع|الى|على|بـ?)\s*)?(?:احد|حد|شخص|موظف|الفريق|فريق|الورشة|الاستوديو|بكم|معكم|wrp)|(?:كيف|ممكن)\s+(?:اتواصل|اتصل)\s+(?:معكم|بكم)/u;
  const contactNumberAr = /(?:رقم\s+(?:(?:ال)?واتس(?:اب)?|الهاتف|التلفون|التليفون|الجوال|الورشة|التواصل)|رقمكم|اتصلوا (?:علي|بي)|كلمني|كلموني)/u;
  return contactTeam.test(text) || contactNumber.test(text) || contactTeamAr.test(text) || contactNumberAr.test(text);
}

/** Preserve a named wash level when opening the review. Multiple levels leave the choice open. */
export function washReviewNotes(request: string, notes: string) {
  const levels = [...request.matchAll(/\blevel[ -]+[123]\b|(?:المستوى|مستوى)\s+(?:الأول|الاول|الثاني|الثالث|[١٢٣123])/gi)];
  if (/(?:\b(?:not|never|except|instead of|skip)\b|(?:لا أريد|بدلاً من|بدل|بدون|باستثناء))/i.test(request)) return notes;
  if (levels.length !== 1 || /(?:\bor\b|أو)\s+(?:[123١٢٣]|الأول|الثاني|الثالث)/i.test(request)) return notes;
  const level = levels[0][0];
  if (notes.toLowerCase().includes(level.toLowerCase())) return notes;
  return notes ? level + ' · ' + notes : level;
}
