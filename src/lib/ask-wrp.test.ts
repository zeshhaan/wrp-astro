import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogueReply, vehicleQuestions } from './ask-wrp-fallback';
import { washReviewNotes } from './ask-wrp';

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
