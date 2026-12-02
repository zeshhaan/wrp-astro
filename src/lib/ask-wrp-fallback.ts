import { carModels } from '@/designs/studio/quote/models';
import type { AskService, ChatMessage } from './ask-wrp';

export const vehicleQuestions = {
  en: 'What make and model should I put on your enquiry?',
  ar: 'ما نوع سيارتك وطرازها لنضيفهما إلى الطلب؟',
};

const vehicles = carModels.map(model => model.name).sort((a, b) => b.length - a.length);
const levels = [
  /\blevel[ -]+1\b|(?:ال)?مستوى\s+(?:الأول|الاول|[١1])/i,
  /\blevel[ -]+2\b|(?:ال)?مستوى\s+(?:الثاني|[٢2])/i,
  /\blevel[ -]+3\b|(?:ال)?مستوى\s+(?:الثالث|[٣3])/i,
] as const;
const levelIds = ['level1', 'level2', 'level3'] as const;
const wash = /\bwash\b|غسيل|غسل/i;
const interior = /\binterior\b|مقصورة|تنظيف داخلي|التنظيف الداخلي/i;
const price = /\b(?:prices?|how much|costs?|pricing)\b|(?:سعر|أسعار|تكلفة|بكم)/i;
const booking = /^(?:please\s+)?(?:book\b|(?:prepare|start|open)\b.*\b(?:enquiry|quote|request)\b|i(?:['’]d like| would like| want| need) to (?:book|request|schedule|arrange)\b)|^(?:أريد|اريد|أود|اود|أرغب في)\s+(?:حجز|طلب)|^احجز/i;

function namedVehicle(text: string) {
  const lower = text.toLowerCase();
  const name = vehicles.find(car => lower.includes(car.toLowerCase()));
  if (name) {
    const start = lower.indexOf(name.toLowerCase());
    return text.slice(start, start + name.length);
  }
  const literal = text.match(/(?:for my\s+|لسيارتي\s+)([^؟?!.,،\n@]{2,75})/i)?.[1]
    ?.split(/\s+(?:on|at|tomorrow|today|this|please|for|يوم|غداً|غدا|الساعة|من فضلك)(?:\s|$)/i)[0].trim();
  if (literal && literal.split(/\s+/).length <= 6 && !/\d{6}|same car|السيارة نفسها/i.test(literal)) return literal;
  return text.match(/(?:نيسان\s+)?باترول|(?:تويوتا\s+)?(?:كامري|لاند كروزر)/)?.[0] ?? '';
}

// The local handoff is limited to explicit requests. Open-ended questions go to AI Search.
export function catalogueReply(messages: ChatMessage[], page: AskService, locale: 'en' | 'ar') {
  const latest = messages[messages.length - 1].content.trim();
  const followup = messages.at(-2)?.content.startsWith(vehicleQuestions[locale]);
  if (followup && /[?؟]/.test(latest) && !booking.test(latest)) return;
  const previous = messages.at(-3)?.content ?? '';
  const request = followup && !booking.test(latest) ? previous : latest;
  const body = request.toLowerCase();
  const hasWash = wash.test(body);
  const hasInterior = interior.test(body);
  const isPrice = price.test(latest);
  const isBooking = booking.test(request) && !isPrice;
  if (/(?:\b(?:not|never|cancel|instead|don't|don’t)\b|لا أريد|لا اريد|إلغاء|بدلاً من)/i.test(latest)) return;
  if ((!hasWash && !hasInterior) || (!isPrice && !isBooking) || (isBooking && hasWash && hasInterior)) return;
  const service: AskService = hasInterior && !hasWash ? 'interior-deep-cleaning' : hasWash ? 'premium-car-wash' : page;
  let vehicle = namedVehicle(latest);
  if (!vehicle && /same car|same vehicle|نفس السيارة|السيارة نفسها/i.test(latest)) {
    vehicle = messages.filter(m => m.role === 'user').slice(0, -1).reverse().map(m => namedVehicle(m.content)).find(Boolean) ?? '';
  }
  // Customers can supply any make/model, including one outside the typeahead.
  if (!vehicle && followup && latest.length <= 75 && !/[?!؟@\n]/.test(latest) && !/\d{6}/.test(latest) && !booking.test(latest)) {
    vehicle = latest.replace(/^(?:my car is (?:an? )?|سيارتي\s+)/i, '').replace(/[.،。]+$/, '').trim();
  }
  const prices: Array<typeof levelIds[number] | 'interior'> = [];
  if (isPrice) {
    const chosen = levelIds.filter((_, i) => levels[i].test(body));
    if (hasWash) prices.push(...(chosen.length ? chosen : levelIds));
    if (hasInterior) prices.push('interior');
  }
  const timing = isBooking ? request.match(/(?:\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|يوم |الساعة |غدا|غداً|اليوم)[^.!?؟]{0,100}/i)?.[0] : '';
  return { service, vehicle, review: isBooking, notes: timing ?? '', prices,
    answer: locale === 'ar' ? 'هذه الأسعار من قائمة WRP.' : 'Here are the prices from WRP’s service catalogue.' };
}
