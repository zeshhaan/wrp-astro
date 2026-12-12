/**
 * The link set every Studio header variant renders, in English or Arabic.
 *
 * It is the live site's navigation (src/components/Navigation.astro), so a
 * variant can replace the header without changing a single internal link:
 * the six service pages (car wash last), Blog, Portfolio, Reviews, About and
 * Contact, the home logo, the language switch and the tracked phone/maps links.
 * Labels come from the live translations and the service .mdx titles; `short`
 * is the live desktop bar's short name for each service (PPF, CERAMIC COATING…).
 */
import { getCollection } from 'astro:content';
import { localizeUrl, toLocalNum } from '@/i18n/utils';
import { t, type Locale, type TranslationKey } from '@/i18n/translations';
import { contact, proof, services as serviceData, type Service } from '../../data';

export type NavService = {
  slug: string;
  name: string;
  short: string;
  href: string;
  /** "From AED 999", or the "priced after inspection" line. */
  price: string;
  time: string;
  line: string;
  image: string;
  imageAlt: string;
};

/** The live navigation's short service names (translations `nav.service.*`). */
const shortKey: Record<string, TranslationKey> = {
  'paint-protection-film': 'nav.service.ppf',
  'ceramic-coating': 'nav.service.ceramicCoating',
  'window-film': 'nav.service.windowFilm',
  polish: 'nav.service.polish',
  'premium-car-wash': 'nav.service.carWash',
  'leather-upholstery': 'nav.service.upholstery',
  'car-mats': 'nav.service.carMats',
};

const words = {
  en: {
    quote: 'Get a quick quote',
    whatsapp: 'WhatsApp us',
    call: 'Call us',
    menu: 'Menu',
    close: 'Close menu',
    from: 'From',
    inspection: 'Priced after inspection',
    openNow: 'Open now',
    until: 'until 9:30 PM',
    closedNow: 'Closed now',
    opensAt: 'opens 9 AM',
    opensSat: 'opens Saturday 9 AM',
    reviews: 'Google reviews',
    talk: 'Not sure which one?',
    talkLine: 'Send us a photo of your car and we will tell you what it needs.',
    skip: 'Skip to content',
    home: 'WRP by YACO Automotive, home',
  },
  ar: {
    quote: 'اطلب عرض سعر',
    whatsapp: 'راسلنا على واتساب',
    call: 'اتصل بنا',
    menu: 'القائمة',
    close: 'إغلاق القائمة',
    from: 'من',
    inspection: 'السعر بعد المعاينة',
    openNow: 'مفتوح الآن',
    until: 'حتى ٩:٣٠ م',
    closedNow: 'مغلق الآن',
    opensAt: 'نفتح ٩ ص',
    opensSat: 'نفتح السبت ٩ ص',
    reviews: 'تقييمات Google',
    talk: 'لست متأكدًا؟',
    talkLine: 'أرسل لنا صورة سيارتك وسنخبرك بما تحتاجه.',
    skip: 'تخطَّ إلى المحتوى',
    home: 'WRP by YACO Automotive، الصفحة الرئيسية',
  },
};

export type HeaderWords = (typeof words)['en'];

export async function getHeaderNav(locale: Locale) {
  const isArabic = locale === 'ar';
  const num = (n: string | number) => toLocalNum(n, locale);
  const aed = (n: number) => (isArabic ? `${num(n.toLocaleString('en-US'))} درهم` : `AED ${n.toLocaleString('en-US')}`);
  const w = words[locale];

  const entries = (await getCollection('services')).filter((s) => (isArabic ? s.id.startsWith('ar/') : !s.id.startsWith('ar/')));
  const services: NavService[] = entries
    .map((entry) => {
      const slug = entry.id.replace(/^ar\//, '');
      const data = serviceData.find((s) => s.slug === slug) as Service;
      return {
        slug,
        name: entry.data.title,
        short: shortKey[slug] ? t(locale, shortKey[slug]) : isArabic ? entry.data.title : data.short,
        href: localizeUrl(`/services/${slug}/`, locale),
        price: entry.data.startingPrice ? `${w.from} ${aed(entry.data.startingPrice)}` : slug === 'car-mats'
          ? (isArabic ? 'اسأل عن المقاس والسعر' : 'Ask about fit and pricing')
          : w.inspection,
        time: isArabic ? '' : data.time,
        line: isArabic ? entry.data.description : data.line,
        image: data.image,
        imageAlt: data.imageAlt,
      };
    })
    // Car wash last, as in the live navigation.
    .sort((a, b) => Number(a.slug === 'premium-car-wash') - Number(b.slug === 'premium-car-wash'));

  const pages = [
    { key: 'portfolio', label: t(locale, 'nav.portfolio'), href: localizeUrl('/portfolio/', locale) },
    { key: 'reviews', label: t(locale, 'nav.reviews'), href: localizeUrl('/reviews/', locale) },
    { key: 'about', label: t(locale, 'nav.about'), href: localizeUrl('/more-about-wrp/', locale) },
    { key: 'blog', label: t(locale, 'nav.blog'), href: localizeUrl('/blog/', locale) },
    { key: 'contact', label: t(locale, 'nav.contact'), href: localizeUrl('/contact-us/', locale) },
  ];

  return {
    locale,
    dir: isArabic ? ('rtl' as const) : ('ltr' as const),
    altLang: isArabic ? ('en' as const) : ('ar' as const),
    words: w,
    servicesLabel: t(locale, 'nav.services'),
    services,
    pages,
    home: localizeUrl('/', locale),
    langLabel: isArabic ? t(locale, 'lang.switchToEnglish') : t(locale, 'lang.switchToArabic'),
    // Same tracked short links as the live trust bar.
    phone: { display: num('+971 54 717 3000'), href: 'https://dub.sh/wrp-phone' },
    maps: { label: t(locale, 'home.contact.address1'), href: 'https://dub.sh/wrp-map' },
    hours: isArabic ? contact.hoursAr : contact.hours,
    schedule: contact.schedule,
    rating: { value: num(proof.rating), count: num(proof.reviewCountDisplay), href: localizeUrl(proof.reviewsUrl, locale) },
  };
}

export type HeaderNav = Awaited<ReturnType<typeof getHeaderNav>>;
