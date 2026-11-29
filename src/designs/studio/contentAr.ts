/**
 * Arabic copy for the Studio homepage (site/ArHomePage.astro), translated from
 * the English copy in content.ts and data.ts. Prices, links, photos and review
 * texts come from the English data, so the two homepages cannot drift apart.
 * Needs a native speaker's read before it goes live.
 */
import { toLocalNum } from '@/i18n/utils';
import { contact, lounge, proof, whatsappLink, work } from '../data';
import { reviews, serviceCards, whyPhotos, type Card, type Review } from './content';

export const num = (n: string | number) => toLocalNum(n, 'ar');

/** "5,999" → "٥٬٩٩٩", with the Arabic thousands separator. */
const amount = (n: number) => num(n.toLocaleString('en-US')).replace(/,/g, '٬');

/** "120+" → "+١٢٠", the way the live Arabic pages write counts. */
export const reviewCount = `+${num(proof.reviewCountDisplay.replace('+', ''))}`;
export const rating = num(proof.rating);

/**
 * The phone number in Arabic digits. Spaces between Arabic-digit groups count
 * as right to left, which flips the groups round even inside dir="ltr"; a
 * left-to-right mark after each space keeps them in order.
 */
export const phone = num(contact.phoneDisplay).replace(/ /g, ' \u200e');

export const whatsappQuote = whatsappLink('مرحباً WRP، أود الحصول على عرض سعر لسيارتي.');

const cardCopy: Record<string, Pick<Card, 'name' | 'line' | 'linkLabel' | 'alt'>> = {
  'paint-protection-film': {
    name: 'فيلم حماية الطلاء (PPF)',
    line: 'فيلم TPU شفاف ذاتي الإصلاح، مصمم لحماية الطلاء من ضربات الحصى القوية واحتكاك الرمال وحرارة الخليج الشديدة.',
    linkLabel: 'اعرف المزيد عن فيلم حماية الطلاء',
    alt: 'فنّيون يمدّون فيلم حماية شفافاً فوق غطاء المحرك',
  },
  'borophene-coating': {
    name: 'طلاء البوروفين',
    line: 'قد يكون طلاء البوروفين أحد أنواع طلاء السيراميك. يطرد الماء ويساعد على حماية طلاء السيارة والزجاج والجنوط من الخدوش الخفيفة والملوّثات الكيميائية.',
    linkLabel: 'اعرف المزيد عن طلاء البوروفين',
    alt: 'انعكاس أضواء الورشة على طلاء أودي Q8 الأزرق بعد تطبيق طلاء البوروفين',
  },
  'interior-deep-cleaning': {
    name: 'التنظيف العميق للمقصورة',
    line: 'تنظيف المقاعد والسجاد بالاستخلاص، وترطيب الجلد ومعالجة البقع والروائح.',
    linkLabel: 'اعرف المزيد عن تنظيف المقصورة',
    alt: 'فنّي يرتدي قفازاً وينظّف الجزء الأسود من مقعد مرسيدس AMG ثنائي اللون',
  },
  'vehicle-wrapping': {
    name: 'تغليف السيارات بالفينيل',
    line: 'فيلم بسماكة ٣ إلى ٤ مِل يقاوم الحرارة والبقع ويحمي الطلاء من الخدوش البسيطة، بضمان ثلاث سنوات.',
    linkLabel: 'اعرف المزيد عن تغليف السيارات',
    alt: 'فنّي يثبّت غلاف فينيل أسود مطفياً على جزء منحنٍ من هيكل سيارة',
  },
  detailing: {
    name: 'العناية الشاملة (ديتيلنج)',
    line: 'عناية من المستوى الثالث للداخل والخارج: إزالة الشوائب الحديدية، وتنظيف السجاد بالاستخلاص، وتنظيف عميق لحجرة المحرك، وطبقة حماية تدوم ٦ أشهر.',
    linkLabel: 'اعرف المزيد عن مستويات العناية الشاملة',
    alt: 'فنّيان من WRP يعملان على سيارة لكزس سوداء وغطاء محركها مرفوع',
  },
  polish: {
    name: 'تلميع الهيكل وتصحيح الطلاء',
    line: 'غسيل من ٢٠ خطوة لإزالة الملوّثات، يليه تصحيح الطلاء ثم حمايته بطبقة شمع.',
    linkLabel: 'اعرف المزيد عن تلميع الهيكل وتصحيح الطلاء',
    alt: 'فنّي من WRP يستخدم آلة تلميع على غطاء محرك سيارة دفع رباعي',
  },
  'ceramic-coating': {
    name: 'طلاء السيراميك',
    line: 'طبقة زجاجية من النانو سيراميك طاردة للماء، تمنح لمعاناً فائقاً ومقاومة للمواد الكيميائية وغسيلاً سهلاً عند الصيانة.',
    linkLabel: 'اعرف المزيد عن طلاء السيراميك',
    alt: 'يد بقفاز تمرّر أداة تطبيق الطلاء على سطح سيارة أسود لامع',
  },
  'leather-upholstery': {
    name: 'تنجيد المقصورة وترميمها',
    line: 'تبديل الجلد وترميم المقاعد والخياطة حسب الطلب، مع تجديد بطانة السقف وألواح الأبواب ولوحة القيادة.',
    linkLabel: 'اعرف المزيد عن الجلد والتنجيد',
    alt: 'مقاعد جلدية حمراء بخياطة بارزة وكسوة أبواب باللون نفسه',
  },
  'window-film': {
    name: 'تظليل النوافذ',
    line: 'عزل للأشعة تحت الحمراء يصل إلى ٩٨٪ وحجب لما لا يقل عن ٩٩٪ من الأشعة فوق البنفسجية، بضمان يصل إلى ست سنوات.',
    linkLabel: 'اعرف المزيد عن تظليل النوافذ',
    alt: 'نوافذ جانبية مظلّلة لسيارة سوزوكي جيمني كحلية داخل ورشة WRP',
  },
  'premium-car-wash': {
    name: 'غسيل سيارات فاخر',
    line: 'ثلاثة مستويات من الغسيل اليدوي للسيدان والدفع الرباعي، مع حماية بالسيراميك في المستويين الثاني والثالث.',
    linkLabel: 'اعرف المزيد عن الغسيل الفاخر',
    alt: 'فريق WRP يغسل سوبارو WRX STI زرقاء مغطاة بالرغوة يدوياً',
  },
  wrap: {
    name: 'التغليف والتعديلات الجمالية حسب الطلب',
    line: 'تغليف فينيل جزئي، ولمسات على الكبوت، وتحويل القطع إلى الأسود الساتان، وباقات إزالة الكروم، بتركيب دقيق لا تظهر فيه الحواف.',
    linkLabel: 'استفسر عن التغليف والتعديلات الجمالية',
    alt: 'لقطة مقرّبة لتغليف غطاء المحرك بالأسود المطفي بجوار طلاء الهيكل الأبيض الأصلي',
  },
  'architectural-tint': {
    name: 'تظليل نوافذ المنازل أو الزجاج المعماري',
    line: 'حماية من الحرارة والأشعة فوق البنفسجية بأفلام معمارية فاخرة، لأجواء داخلية أبرد وخصوصية أكبر.',
    linkLabel: 'استفسر عن تظليل نوافذ المنازل أو الزجاج المعماري',
    alt: 'صورة توضيحية لفنّي يستخدم ممسحة لتثبيت فيلم عازل للشمس على نافذة منزل',
  },
};

/** The service cards, in the same order and with the same prices as the English ones. */
export const serviceCardsAr: Card[] = serviceCards.map((c) => {
  const copy = cardCopy[c.key];
  if (!copy) throw new Error(`studio: missing Arabic copy for the ${c.key} card`);
  return { ...c, ...copy, price: c.from ? `من ${amount(c.from)} د.إ` : 'السعر بعد معاينة السيارة' };
});

export const serviceOptionsAr = [
  'فيلم حماية الطلاء (PPF)',
  'العناية الشاملة (ديتيلنج)',
  'تلميع وتصحيح الطلاء',
  'طلاء السيراميك',
  'طلاء البوروفين',
  'تغليف السيارات بالفينيل',
  'التنظيف العميق للمقصورة',
  'الجلد والتنجيد',
  'تظليل النوافذ',
  'غسيل سيارات فاخر',
  'التغليف والتعديلات الجمالية',
  'تظليل زجاج المنازل والمباني',
  'لست متأكداً بعد',
];

/** The English reviews' service tags in Arabic. The review texts stay as the customers wrote them. */
const reviewService: Record<string, string> = {
  'Matte STEK PPF, Golf GTI': 'فيلم STEK مطفي، جولف GTI',
  'Level 2 detailing': 'عناية شاملة، المستوى الثاني',
  'Ceramic coating, FJ Cruiser': 'طلاء سيراميك، FJ كروزر',
  'STEK DYNOshield PPF, Jaecoo J7': 'فيلم STEK DYNOshield، Jaecoo J7',
  'PPF re-install & floor mats': 'إعادة تركيب PPF ودواسات أرضية',
  Detailing: 'عناية شاملة',
  'Paint protection film': 'فيلم حماية الطلاء',
  'Window tinting': 'تظليل النوافذ',
  'Wrap: matte black bonnet & spoiler': 'تغليف: كبوت وجناح خلفي بالأسود المطفي',
  'Upholstery & detailing': 'تنجيد وعناية شاملة',
  'Bonnet paint repair & polish': 'إصلاح طلاء الكبوت وتلميعه',
  'Polish & detailing': 'تلميع وعناية شاملة',
  'PPF, tint & floor mats': 'PPF وتظليل ودواسات أرضية',
  'PPF & window tint': 'PPF وتظليل نوافذ',
};
export const reviewsAr: Review[] = reviews.map((r) => {
  const service = reviewService[r.service];
  if (!service) throw new Error(`studio: missing Arabic tag for the review service "${r.service}"`);
  return { ...r, service };
});

/**
 * Why choose WRP. The customer quotes are translated (and the page says so);
 * the originals are in content.ts.
 */
export const whyPointsAr = [
  {
    title: 'صور وفيديوهات أثناء العمل',
    body: 'نرسل لك صوراً وفيديوهات ونحن نعمل، فتتابع سيارتك خطوة بخطوة من دون أن تضطر للحضور.',
    quote: 'أبقوني على اطلاع طوال العملية بالصور والفيديوهات.',
    author: 'Leno Thomas',
  },
  {
    title: 'جاهزة في الموعد',
    body: 'نحدد لك موعد التسليم قبل أن نبدأ، ونلتزم به.',
    quote: 'استلمت السيارة في الموعد الذي وعدوني به تماماً.',
    author: 'Leno Thomas',
  },
  {
    title: 'أفلام أصلية وضمان حقيقي',
    body: 'أفلام حماية الطلاء من Avery Dennison وSTEK بضمان يبدأ من خمس سنوات بحسب الفيلم، وطلاءات السيراميك بضمان من سنتين إلى ٧ سنوات.',
    quote: 'اخترت فيلم حماية الطلاء من Avery Dennison لسيارتي.',
    author: 'Salim Sali',
  },
  {
    title: 'أسعار عادلة من غير ضغط',
    body: 'أسعار البداية موجودة في هذه الصفحة. نشرح لك الخيارات والقرار لك، ولا نفرض عليك أي إضافات.',
    quote: 'لم يحاولوا أن يبيعوني أي إضافات لا داعي لها.',
    author: 'Ameena Shajahan',
  },
];

const photoCopy: Record<string, { alt: string; caption: string }> = {
  '/review-images/leno_thomas_2': {
    alt: 'تويوتا FJ كروزر رمادية بطلاء سيراميك جديد، من الأمام داخل استوديو WRP',
    caption: 'سيارة FJ كروزر الخاصة بـ Leno Thomas بعد طلاء السيراميك.',
  },
  '/review-images/nasar_ck_1': {
    alt: 'كاديلاك إسكاليد سوداء تحت إضاءة استوديو WRP',
    caption: 'كاديلاك إسكاليد الخاصة بـ Nasar CK.',
  },
  '/review-images/sujith_prasad_1': {
    alt: 'سوبارو WRX STI زرقاء أمام جدار شعار WRP',
    caption: 'سوبارو WRX STI الخاصة بـ Sujith Prasad.',
  },
  '/review-images/ritha_farzana_1': {
    alt: 'سيارة نيسان حمراء في استوديو WRP',
    caption: 'سيارة نيسان الخاصة بـ Ritha Farzana.',
  },
};
export const whyPhotosAr = whyPhotos.map((p) => {
  const copy = photoCopy[p.base];
  if (!copy) throw new Error(`studio: missing Arabic copy for the photo ${p.base}`);
  return { ...p, ...copy };
});

export const statsAr = [
  { value: rating, label: 'تقييم Google' },
  { value: reviewCount, label: 'مراجعة على Google' },
  { value: `${num(5)} سنوات`, label: 'الحد الأدنى لضمان فيلم PPF' },
  { value: `${num(6)} أيام`, label: 'من السبت إلى الخميس' },
];

export const aboutChecklistAr = [
  'أفلام STEK الأصلية لحماية الطلاء (تقنية الإصلاح الذاتي)',
  'ضمان فيلم حماية الطلاء يبدأ من خمس سنوات بحسب الفيلم',
  'طلاءات سيراميك 9H متعددة الطبقات بحماية من سنتين إلى ٧ سنوات',
  'غسيل يدوي آمن باستخدام مياه مفلترة منزوعة الأيونات',
];

export const loungeListAr = ['بلياردو', 'ألعاب لوحية', 'قهوة وكرك', 'شاشة كبيرة', 'مكيّفة', 'جدار زجاجي يطل على الورش'];

export const loungePhotoAr = {
  ...lounge.photos[0],
  alt: 'صالة WRP مع طاولة بلياردو وشاشة كبيرة وكنبة زرقاء',
  caption: 'بلياردو وشاشة كبيرة وكنبة. الصورة من العميل Venkat K.',
};
/** Translated from lounge.quotes[0]. */
export const loungeQuoteAr = { text: 'شعرت أنه ليس مجرد كراج عادي، بل أقرب إلى صالة راقية.', author: lounge.quotes[0].author };

const workCopy: Record<string, { title: string; what: string }> = {
  'Porsche Boxster Spyder': { title: 'بورشه بوكستر سبايدر', what: 'حماية طلاء كاملة' },
  'Porsche 911': { title: 'بورشه 911', what: 'طلاء سيراميك وعناية شاملة' },
  'Lotus Exige': { title: 'لوتس إكسيج', what: 'تصحيح طلاء وسيراميك' },
  'Subaru WRX STI': { title: 'سوبارو WRX STI', what: 'غسيل وحماية طلاء' },
  'Lexus LX 570': { title: 'لكزس LX 570', what: 'باقة عناية شاملة' },
  'Toyota Supra & Lotus': { title: 'تويوتا سوبرا ولوتس', what: 'عناية بمستوى صالات العرض' },
};
export const workAr = work.map((w) => {
  const copy = workCopy[w.title];
  if (!copy) throw new Error(`studio: missing Arabic copy for the ${w.title} project`);
  return { ...w, ...copy };
});
