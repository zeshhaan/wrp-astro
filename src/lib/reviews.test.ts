// @ts-expect-error Bun supplies this module at test runtime.
import { describe, expect, test } from 'bun:test';
import { getAllReviews, getBestReviewForService, getReviewsForService } from './reviews';
import { translatedExcerpt } from '../designs/studio/review-excerpts-ar';

describe('service testimonials', () => {
  test('leaves an unmatched service empty', () => {
    expect(getReviewsForService('unlisted-service')).toEqual([]);
    expect(getBestReviewForService('unlisted-service')).toBeUndefined();
  });

  test('keeps the Pajero cabin clean and PPF installation on the appropriate pages', () => {
    const cabin = getReviewsForService('interior-deep-cleaning').map(review => review.reviewerName);
    expect(cabin).toContain('Dilshan Dissanayake');
    expect(cabin).not.toContain('Siddik Akbar');
    expect(getReviewsForService('paint-protection-film').some(review => review.reviewerName === 'Siddik Akbar')).toBe(true);
  });

  test('each featured excerpt is unique to its service, verbatim and translated', () => {
    const featured = getAllReviews().filter(review => review.featuredService);
    for (const review of featured) {
      const service = review.featuredService!;
      expect(getBestReviewForService(service)?.reviewId).toBe(review.reviewId);
      expect(review.text).toContain(review.highlightQuote);
      expect(translatedExcerpt(review.highlightQuote)).toBeTruthy();
    }
  });
});
