import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indexedPath, missingPageTerms, rankByWords } from './wrp-page-search';

test('recovers descriptive terms and ignores unrelated URL parameters', () => {
  assert.equal(missingPageTerms(new URL('https://wrp.example/old/wash?email=private@example.org&q=car+wash&utm_source=ad')), 'car wash');
  assert.equal(missingPageTerms(new URL('https://wrp.example/old/interior-deep-cleaning-packages')), 'interior deep cleaning packages');
  assert.equal(missingPageTerms(new URL('https://wrp.example/reset/12345678')), '');
});

test('only WRP URLs can supply an indexed suggestion in the requested language', () => {
  assert.equal(indexedPath('https://wrpdetailing.ae/services/premium-car-wash/', true), '/ar/services/premium-car-wash/');
  assert.equal(indexedPath('https://example.org/services/premium-car-wash/', false), undefined);
  assert.deepEqual(rankByWords([{href:'/services/premium-car-wash/', title:'Premium Car Wash'}], 'nonexistent'), []);
});
