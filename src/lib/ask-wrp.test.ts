import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogueReply, vehicleQuestions } from './ask-wrp-fallback';
import { findExcerpt } from './ask-wrp-excerpt';
import { washReviewNotes, wantsStudioContact } from './ask-wrp';
import { washPriceClass } from '../designs/studio/quote/models';

test('routes direct requests for the studio to its contact channels in both languages', () => {
  for (const request of ['Can I speak to a human?', 'Connect me with your studio team',
    'How do I get in touch?', 'I’m not sure which service I need. Can I speak to the team?',
    'Please call me', "What's your WhatsApp number?",
    'أريد التحدث مع الفريق', 'أبغى أكلم أحد من الورشة', 'كيف أتواصل معكم؟', 'ممكن رقم الواتساب؟']) {
    assert.equal(wantsStudioContact(request), true, request);
  }
  for (const request of ["Don't call me", 'Can the studio do a wash?', 'Book a wash and reply on WhatsApp',
    'Can I book without a contact number?', 'لا أريد التواصل مع الفريق', 'أريد حجز غسيل وأفضّل الرد عبر واتساب']) {
    assert.equal(wantsStudioContact(request), false, request);
  }
});

test('selects the same wash price band for entered and corrected Arabic or English models', () => {
  for (const model of ['Nissan Patrol', 'نيسان باترول', 'Mitsubishi Pajero', 'ميتسوبيشي باجيرو']) {
    assert.equal(washPriceClass(model), 'suv');
  }
  assert.equal(washPriceClass('تويوتا كامري'), 'sedan');
  assert.equal(washPriceClass('Unlisted vehicle'), undefined);
});

test('retains an explicit wash package alongside the customer’s other details', () => {
  assert.equal(washReviewNotes('Book a Level 2 wash on Saturday', 'Saturday'), 'Level 2 · Saturday');
  assert.equal(washReviewNotes('أريد حجز غسيل المستوى الثاني', ''), 'المستوى الثاني');
  assert.equal(washReviewNotes('Book Level 2', 'Level 2 for Saturday'), 'Level 2 for Saturday');
});

test('keeps the choice open when the customer mentions alternatives', () => {
  assert.equal(washReviewNotes('Level 2 or Level 3', ''), '');
  assert.equal(washReviewNotes('المستوى ٢ أو ٣', ''), '');
  assert.equal(washReviewNotes('Book a wash, but not Level 3', ''), '');
});


test('catalogue fallback prices the requested services without turning a comparison into a booking', () => {
  const reply = catalogueReply([{ role: 'user', content: 'How much for a Level 2 wash and interior deep cleaning for my Nissan Patrol?' }], 'premium-car-wash', 'en');
  assert.deepEqual(reply?.prices, ['level2', 'interior']);
  assert.equal(reply?.vehicle, 'Nissan Patrol');
  assert.equal(reply?.review, false);
});

test('a booking keeps its language, service and vehicle if search is unavailable', () => {
  const request = { role: 'user' as const, content: 'أريد حجز غسيل المستوى الثاني.' };
  const selected = catalogueReply([request, { role: 'assistant', content: vehicleQuestions.ar }, { role: 'user', content: 'سيارتي نيسان باترول.' }], 'interior-deep-cleaning', 'ar');
  assert.equal(selected?.service, 'premium-car-wash');
  assert.equal(selected?.vehicle, 'نيسان باترول');
  assert.equal(selected?.review, true);
  const declined = catalogueReply([{ role: 'user', content: "I don't want to book a car wash." }], 'premium-car-wash', 'en');
  assert.equal(declined, undefined);
  const other = catalogueReply([{ role: 'user', content: 'Please book a wash for my Alpine A110 tomorrow.' }], 'premium-car-wash', 'en');
  assert.equal(other?.vehicle, 'Alpine A110');
  assert.equal(other?.notes, 'tomorrow');
});


test('retains the vehicle for an Arabic booking follow-up', () => {
  const reply = catalogueReply([
    { role: 'user', content: 'كم سعر الغسيل لسيارتي نيسان باترول؟' },
    { role: 'assistant', content: '١٩٩ د.إ' },
    { role: 'user', content: 'أريد حجز غسيل المستوى الثاني للسيارة نفسها.' },
  ], 'premium-car-wash', 'ar');
  assert.equal(reply?.vehicle, 'نيسان باترول');
});

test('retrieval fallback quotes the matching WRP guide in the visitor’s language', () => {
  const english = 'A soft brush frees dry sand trapped under the seats before vacuuming.';
  const arabic = 'نستخدم فرشاة ناعمة لتحرير الرمل العالق تحت المقاعد قبل التنظيف بالمكنسة.';
  const path = '/blog/interior-deep-detailing-process-dubai/';
  const chunk = (key: string, text: string) => ({ item: { key }, text, score: 0.9 });
  const chunks = [
    chunk('https://example.com' + path, english),
    chunk('https://wrpdetailing.ae' + path, '## Seats\n' + english),
    chunk('https://wrpdetailing.ae/ar' + path, arabic),
  ];
  assert.deepEqual(findExcerpt(chunks, 'How do you remove sand under seats?', 'en'), { answer: english, href: path });
  assert.deepEqual(findExcerpt(chunks, 'كيف تزيلون الرمل تحت المقاعد؟', 'ar'), { answer: arabic, href: '/ar' + path });
  assert.equal(findExcerpt(chunks, 'window tint', 'en'), undefined);
  assert.equal(findExcerpt(chunks.slice(0, 1), 'sand', 'en'), undefined);
});
