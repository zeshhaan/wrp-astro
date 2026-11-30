import { toLocalNum } from '../i18n/utils';
import type { Locale } from '../i18n/translations';
import reviewsData from '../../data/google-reviews.json';

export interface Review {
  reviewId: string;
  reviewerName: string;
  reviewerInfo: string;
  profilePhoto: string;
  profileLink: string;
  stars: number;
  date: string;
  text: string;
  images: string[];
  localImages: string[];
  localImageAlts?: Record<string, Record<Locale, string>>;
  /** Selected crops from this review for service pages. An empty list shows the text alone. */
  servicePhotos?: { src: string; alt: Record<Locale, string> }[];
  localAvatar: string;
  likes: number;
  ownerResponse: string;
  ownerResponseDate: string;
  serviceTags: string[];
  highlightQuote: string;
  featured: boolean;
  /**
   * Show this review's photos on the portfolio page too, under its first
   * service tag: `true` for all of them, or the photo numbers to show
   * ([1, 3] = the 1st and 3rd photo). Leave it out for none.
   */
  portfolio?: boolean | number[];
}

export interface ReviewBusiness {
  name: string;
  rating: number;
  totalReviews: number;
  address: string;
  phone: string;
  website: string;
  category: string;
}

export function getAllReviews(): Review[] {
  return reviewsData.reviews as Review[];
}

export function getBusiness(): ReviewBusiness {
  return reviewsData.business as ReviewBusiness;
}

/** Marketing-friendly review count (rounded down to nearest 10, e.g. 134 -> "130+") */
export function getDisplayCount(): string {
  const total = getBusiness().totalReviews;
  const rounded = Math.floor(total / 10) * 10;
  return `${rounded}+`;
}

export function getReviewsWithImages(): Review[] {
  return getAllReviews().filter(r => r.localImages && r.localImages.length > 0);
}

export function getReviewsForService(serviceSlug: string): Review[] {
  const serviceReviews = getAllReviews().filter(r =>
    r.serviceTags?.includes(serviceSlug)
  );
  // If fewer than 2 service-specific reviews, supplement with top generic ones
  if (serviceReviews.length < 2) {
    const generic = getAllReviews()
      .filter(r => r.text.length > 100 && !serviceReviews.includes(r))
      .slice(0, 3 - serviceReviews.length);
    return [...serviceReviews, ...generic];
  }
  return serviceReviews;
}

export function getFeaturedReviews(): Review[] {
  return getAllReviews().filter(r => r.featured);
}

/** Pick the single best review for a given service (for blade inserts) */
export function getBestReviewForService(serviceSlug: string): Review | undefined {
  const reviews = getReviewsForService(serviceSlug);
  // Prefer one with images and a highlight quote
  return reviews.find(r => r.localImages?.length > 0 && r.highlightQuote)
    || reviews.find(r => r.highlightQuote)
    || reviews[0];
}

const serviceNameMap: Record<string, string> = {
  'ceramic-coating': 'ceramic coating',
  'paint-protection-film': 'paint protection film (PPF)',
  'polish': 'car polish and paint correction',
  'window-film': 'window tinting',
  'premium-car-wash': 'premium car wash and detailing',
  'leather-upholstery': 'leather and upholstery',
  'car-mats': 'custom car floor mats',
  'graphene-coating': 'graphene coating',
};

/** Build descriptive alt text for review images (SEO + AI-friendly) */
export function getReviewImageAlt(review: Review, photoIndex: number, locale: Locale = 'en'): string {
  const description = review.localImageAlts?.[review.localImages[photoIndex]]?.[locale];
  if (description) return description;
  if (locale === 'ar') {
    return `سيارة ${review.reviewerName} بعد العناية بها في WRP. الصورة ${toLocalNum(photoIndex + 1, locale)} من ${toLocalNum(review.localImages.length || 1, locale)} في تقييم العميل.`;
  }
  const services = review.serviceTags
    ?.map(tag => serviceNameMap[tag] || tag.replace(/-/g, ' '))
    .join(' and ') || 'car detailing';
  const total = review.localImages?.length || 1;
  return `${review.reviewerName}'s vehicle after ${services} at WRP Detailing Studio — verified customer review photo ${photoIndex + 1} of ${total}`;
}

export function getReviewPhotos(review: Review, locale: Locale, useServiceCrops = false) {
  if (useServiceCrops && review.servicePhotos) {
    return review.servicePhotos.map((photo) => ({ src: photo.src, alt: photo.alt[locale] }));
  }
  return review.localImages.map((path, index) => ({
    src: `/${path}`,
    alt: getReviewImageAlt(review, index, locale),
  }));
}

const reviewMonthAr = new Intl.DateTimeFormat('ar-AE-u-ca-gregory-nu-arab', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});

export function reviewDate(value: string, locale: Locale): string {
  if (locale === 'en' || !/^[A-Z][a-z]+ [0-9]{4}$/.test(value)) return value;
  const time = Date.parse(`1 ${value} 12:00:00 GMT`);
  return Number.isFinite(time) ? reviewMonthAr.format(time) : value;
}

export function reviewerInfo(value: string, locale: Locale): string {
  if (locale === 'en') return value;
  return value.split(' · ').map((part) => {
    if (part === 'Local Guide') return 'مرشد محلي';
    const count = /^(\d+) (reviews?|photos?)$/.exec(part);
    if (!count) return part;
    const label = count[2].startsWith('review') ? 'التقييمات' : 'الصور';
    return `${label}: ${toLocalNum(count[1], locale)}`;
  }).join(' · ');
}

export function reviewStars(stars: number, locale: Locale): string {
  return locale === 'ar' ? `${toLocalNum(stars, locale)} من ٥ نجوم` : `${stars} out of 5 stars`;
}

/** Get reviews suitable for marquee display (compact, with text) */
export function getMarqueeReviews(): Review[] {
  return getAllReviews().filter(r => r.text.length > 50);
}

/** Top reviews for schema.org structured data */
export function getSchemaReviews(count = 10): Review[] {
  const scored = getAllReviews()
    .filter(r => r.text.length > 50)
    .map(r => ({
      review: r,
      score: (r.localImages?.length > 0 ? 3 : 0)
        + (r.likes || 0) * 2
        + Math.min(r.text.length / 200, 5)
        + (r.highlightQuote ? 2 : 0),
    }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map(s => s.review);
}
