export const askServices = ['premium-car-wash', 'interior-deep-cleaning'] as const;
export type AskService = typeof askServices[number];
export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export interface AskReply {
  answer: string;
  prices: string[];
  service: AskService;
  vehicle: string;
  notes: string;
  review: boolean;
}

export function isAskService(value: unknown): value is AskService {
  return askServices.some(slug => slug === value);
}
