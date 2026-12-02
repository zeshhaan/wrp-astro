import assert from 'node:assert/strict';
import { test } from 'node:test';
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
