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

/** Preserve a named wash level when opening the review. Multiple levels leave the choice open. */
export function washReviewNotes(request: string, notes: string) {
  const levels = [...request.matchAll(/\blevel[ -]+[123]\b|(?:المستوى|مستوى)\s+(?:الأول|الاول|الثاني|الثالث|[١٢٣123])/gi)];
  if (/(?:\b(?:not|never|except|instead of|skip)\b|(?:لا أريد|بدلاً من|بدل|بدون|باستثناء))/i.test(request)) return notes;
  if (levels.length !== 1 || /(?:\bor\b|أو)\s+(?:[123١٢٣]|الأول|الثاني|الثالث)/i.test(request)) return notes;
  const level = levels[0][0];
  if (notes.toLowerCase().includes(level.toLowerCase())) return notes;
  return notes ? level + ' · ' + notes : level;
}
