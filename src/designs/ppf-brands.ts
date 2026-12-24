import type { Locale } from '@/i18n/translations';

// Display order is shared by both homepages and the quote configurator.
// Keep IDs stable for saved quotes.
export const ppfBrands = [
  { id: 'sirius', name: 'Sirius', logo: '/logos/sirius.webp' },
  { id: 'stek', name: 'STEK', logo: '/logos/stek.png' },
  { id: 'tinybot', name: 'Tinybot', logo: '/logos/tinybot.svg' },
] as const;

export function ppfBrandList(locale: Locale): string {
  return new Intl.ListFormat(locale === 'ar' ? 'ar' : 'en-GB').format(ppfBrands.map(({ name }) => name));
}
