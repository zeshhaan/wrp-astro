/**
 * Studio concept: local content built on the shared data.
 * Everything here is either from data.ts, the service .mdx files, or verbatim
 * Google reviews (REVIEWS.md, read 27 Sep 2026). No invented counts or years.
 */
import { contact, freshQuotes, proof, services, whatsappLink, type Service } from '../data';

export const whatsappQuote = whatsappLink('Hi WRP, I would like a quote for my car.');

export const aed = (n: number) => `AED ${n.toLocaleString('en-US')}`;

export type Card = {
  key: string;
  name: string;
  line: string;
  price: string;
  /** Starting price in AED, or null when priced after inspection (the Arabic cards format their own). */
  from: number | null;
  href: string;
  linkLabel: string;
  image: string;
  alt: string;
  /** CSS object-position for the subject in a landscape card. */
  focus?: string;
  widths?: number[];
  wideImage?: { base: string; widths: number[] };
};

const bySlug = (slug: string) => services.find((s) => s.slug === slug) as Service;
const priceOf = (s: Service) => (s.from ? `From ${aed(s.from)}` : 'Priced after inspection');
const fromService = (slug: string, over: Partial<Card> = {}): Card => {
  const s = bySlug(slug);
  return {
    key: s.slug,
    name: s.name,
    line: s.line,
    price: priceOf(s),
    from: s.from,
    href: s.href,
    linkLabel: `Learn more about ${s.name}`,
    image: s.image,
    alt: s.imageAlt,
    ...over,
  };
};

/**
 * Service cards, in the content brief's order (Linear WRP-139), with its copy word for word. "Detailing" is the Level 3
 * detail from premium-car-wash.mdx (AED 300 sedan / 325 SUV), shown as its own
 * card because customers ask for it by name; it links to the wash page where the
 * levels are listed.
 */
export const serviceCards: Card[] = [
  fromService('paint-protection-film', {
    name: 'Paint Protection Film (PPF)',
    line: 'Clear, self-healing TPU film engineered to protect against high-impact stone chips, sand abrasion, and severe GCC heat.',
  }),
  fromService('polish', {
    name: 'Body Polishing & Paint Correction',
    line: 'A 20-step decontamination wash, paint correction and a protective sealant wax.',
    linkLabel: 'Learn more about paint correction and polish',
    widths: [480, 800, 1000],
  }),
  fromService('borophene-coating', {
    image: '/service-photos/audi-q8-borophene',
    alt: 'Workshop lights reflected in the blue paint of an Audi Q8 after borophene coating',
    focus: '50% 45%',
    widths: [480, 540],
    wideImage: { base: '/service-photos/audi-q8-borophene-wide', widths: [480, 624] },
  }),
  fromService('interior-deep-cleaning', {
    image: '/service-photos/cleaning-mercedes-seat',
    alt: 'A gloved technician cleaning the black insert of a two-tone Mercedes-AMG seat',
    widths: [480, 720],
  }),
  fromService('vehicle-wrapping'),
  fromService('ceramic-coating', {
    line: 'Hydrophobic nano-ceramic glass layer providing ultra-high gloss, chemical resistance, and effortless maintenance washing.',
    image: '/service-photos/coating-applicator',
    alt: 'A gloved hand moving a coating applicator across glossy black paint',
    focus: '57% 45%',
  }),
  {
    key: 'detailing',
    name: 'Detailing',
    line: 'Level 3 interior and exterior detailing: iron decontamination, carpet extraction, engine bay deep clean, and 6-month sealant.',
    price: `From ${aed(300)}`,
    from: 300,
    href: '/services/premium-car-wash/',
    linkLabel: 'Learn more about detailing levels',
    image: '/portfolio/team-detailing-black-lexus-hood',
    alt: 'Two WRP technicians detailing a black Lexus with the bonnet open',
    focus: '50% 90%',
  },
  fromService('leather-upholstery', {
    line: 'Leather replacement, seat restoration and custom stitching for seats, headliners, door panels and dashboards.',
  }),
  // "Window Tinting" on the card for the homepage keyword; the service itself stays "Window Film".
  fromService('window-film', {
    name: 'Window Tinting',
    line: 'Up to 98% infrared rejection, at least 99% UV block and up to six years of warranty.',
    linkLabel: 'Learn more about window tinting',
    focus: '50% 68%',
  }),
  fromService('premium-car-wash', {
    line: 'Three hand-wash levels for sedans and SUVs. Levels 2 and 3 add ceramic sealant protection.',
    image: '/portfolio/team-washing-subaru-sti-foam',
    alt: 'WRP team hand washing a blue Subaru WRX STI covered in foam',
    focus: '50% 83%',
  }),
  {
    key: 'wrap',
    name: 'Custom Wrap & Styling',
    line: 'Partial vinyl wraps, bonnet accents, satin black trim conversions, and chrome delete packages installed with zero-edge precision.',
    price: 'Priced after inspection',
    from: null,
    href: '/contact-us/',
    linkLabel: 'Ask about wrap and styling',
    image: '/review-images/a_khalid_2',
    alt: 'Close-up of the matte black bonnet wrap against the original white bodywork',
  },
  // An illustrative installation image. Enquiries go to the contact form.
  {
    key: 'architectural-tint',
    name: 'Home Window Tint or Architectural Glass Tint',
    line: 'Heat and UV protection using premium architectural film for cooler interiors and privacy.',
    price: 'Priced after inspection',
    from: null,
    href: '/contact-us/',
    linkLabel: 'Ask about home and architectural glass tint',
    image: '/service-photos/architectural-window-film',
    alt: 'Illustration of an installer smoothing solar film onto a residential window with a squeegee',
  },
];

/** Options for the quote form's service select. */
export const serviceOptions = [
  'Paint protection film (PPF)',
  'Detailing',
  'Polish & paint correction',
  'Ceramic coating',
  'Borophene coating',
  'Vehicle wrapping film',
  'Interior deep cleaning',
  'Leather & upholstery',
  'Window tinting',
  'Premium car wash',
  'Wrap & styling',
  'Home & architectural glass tint',
  'Not sure yet',
];

export type Review = { text: string; author: string; service: string };

/**
 * Verbatim Google reviews: the newest (freshQuotes) plus the strongest earlier
 * ones about specific services. Excerpts are whole sentences, typos kept.
 */
const fresh = (author: string, service: string): Review => {
  const q = freshQuotes.find((f) => f.author === author);
  if (!q) throw new Error(`studio: missing fresh quote for ${author}`);
  return { text: q.text, author: q.author, service };
};

export const reviews: Review[] = [
  fresh('arun prasad', 'Matte STEK PPF, Golf GTI'),
  fresh('xiii adventures', 'Level 2 detailing'),
  {
    text: 'The team kept me updated throughout the process with pictures and videos, and the workmanship is truly amazing. Car was delivered exactly on the promised time.',
    author: 'Leno Thomas',
    service: 'Ceramic coating, FJ Cruiser',
  },
  fresh('Ciby Koshy', 'STEK DYNOshield PPF, Jaecoo J7'),
  {
    text: 'They matched the PPF exactly with the same quality and finish as the existing film on the car, and the result is seamless — it blends in like factory installation with excellent attention to detail.',
    author: 'DhaneshKumar KV',
    service: 'PPF re-install & floor mats',
  },
  fresh('Ashik Mubarak', 'Detailing'),
  fresh('Siddik Akbar', 'Paint protection film'),
  fresh('Salwa Shaikh', 'Window tinting'),
  fresh('A Khalid', 'Wrap: matte black bonnet & spoiler'),
  {
    text: 'The seat stitching quality is flawless and looks factory-finished. The full car detailing was done to perfection, and the engine compartment cleaning was incredibly thorough and professionally handled.',
    author: 'Abhi Urs',
    service: 'Upholstery & detailing',
  },
  fresh('Shamim J Mahal', 'Bonnet paint repair & polish'),
  {
    text: 'The shine after the polish was unreal, and the interior looked cleaner than the day I bought it. They kept me updated, delivered on time, and didn’t try to push any unnecessary extras.',
    author: 'Ameena Shajahan',
    service: 'Polish & detailing',
  },
  fresh('Kevin S', 'PPF, tint & floor mats'),
  {
    text: 'I choose avery dennison ppf for my car The team explained everything clearly and delivered on time. My car looks brand new and so easy to maintain now.',
    author: 'Salim Sali',
    service: 'PPF & window tint',
  },
  fresh('Aadithya Dhanesh', 'Detailing'),
];

/** Why choose WRP: each point is backed by what customers wrote. */
export const whyPoints = [
  {
    title: 'Photo & video updates',
    body: 'We send pictures and videos while we work, so you can see the progress without driving over.',
    quote: 'Kept me updated throughout the process with pictures and videos.',
    author: 'Leno Thomas',
  },
  {
    title: 'Ready when we say',
    body: 'We give you a handover time before we start, and we keep to it.',
    quote: 'Car was delivered exactly on the promised time.',
    author: 'Leno Thomas',
  },
  {
    title: 'Proper films, real warranties',
    body: 'PPF warranties start at five years and vary by film. Ceramic coatings carry 2 to 7 years.',
    quote: 'I choose avery dennison ppf for my car.',
    author: 'Salim Sali',
  },
  {
    title: 'Fair prices, no pressure',
    body: 'Starting prices are on this page. We explain the options and you choose; we don’t push extras.',
    quote: 'Didn’t try to push any unnecessary extras.',
    author: 'Ameena Shajahan',
  },
] as const;

/** Customer photos for the why-us crossfade, each from the customer's own Google review. */
export const whyPhotos = [
  {
    base: '/review-images/leno_thomas_2',
    alt: 'Grey Toyota FJ Cruiser with a fresh ceramic coating, front view in the WRP studio',
    caption: 'Leno Thomas’s FJ Cruiser after its ceramic coating.',
  },
  {
    base: '/review-images/nasar_ck_1',
    alt: 'Black Cadillac Escalade under the studio lights at WRP',
    caption: 'Nasar CK’s Cadillac Escalade.',
  },
  {
    base: '/review-images/sujith_prasad_1',
    alt: 'Blue Subaru WRX STI in front of the WRP logo wall',
    caption: 'Sujith Prasad’s Subaru WRX STI.',
  },
  {
    base: '/review-images/ritha_farzana_1',
    alt: 'Red Nissan SUV in the WRP studio',
    caption: 'Ritha Farzana’s Nissan.',
  },
];

/** Only figures we can stand behind. */
export const stats = [
  { value: proof.rating, label: 'Google rating' },
  { value: proof.reviewCountDisplay, label: 'Google reviews' },
  { value: '5 yrs', label: 'PPF warranties start here' },
  { value: '6 days', label: 'Open Sat–Thu' },
];

// Word for word from the content brief (Linear WRP-139), in sentence case.
export const aboutChecklist = [
  'Official STEK paint protection film (self-healing technology)',
  'PPF warranty from five years, depending on the film',
  'Multi-layer 9H ceramic coatings with 2 to 7-year defense',
  'Safe-touch hand washes using filtered deionized water',
];

/** Blog posts to feature (ids in src/content/blog); only ones that exist are shown. */
// Chosen for their covers (bright, subject clear of the text, three different kinds of shot):
// PPF in the WRP studio, window film being fitted, and a leather interior.
export const blogIds = ['what-makes-a-premium-ppf-installation-different', 'professional-window-film-installation', 'leather-upholstery-care-dubai-guide'];

export const loungeList = ['Billiards', 'Board games', 'Coffee & karak', 'Big-screen TV', 'Air-conditioned', 'Glass wall over the bays'];

export { contact, proof };
