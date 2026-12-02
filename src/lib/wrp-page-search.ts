/** Only descriptive words from a missing link or its explicit search field go into search. */
export function cleanSearchTerms(value: string) {
  return value.normalize('NFKC')
    .replace(/\S*(?:@|https?:\/\/|www\.)\S*/gi, ' ')
    .replace(/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}|[a-zA-Z\d]{25,}|\+?\d[\d\s().-]{6,}\d/gu, ' ')
    .replace(/[^\p{L}\p{M}\s]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function missingPageTerms(url: URL) {
  for (const key of ['q', 'query', 'search']) {
    const text = cleanSearchTerms(url.searchParams.get(key) ?? '');
    if (text.length > 1) return text;
  }
  const segments = url.pathname.split('/').filter(Boolean);
  if (segments.some(s => /^(?:api|account|admin|auth|reset|token|verify|_astro|assets)$/i.test(s))) return '';
  const slug = segments.at(-1) ?? '';
  if (/\.(?:js|css|map|svg|png|webp|jpg|ico|php|json|xml)$/i.test(slug)) return '';
  try { return cleanSearchTerms(decodeURIComponent(slug).replace(/\.html?$/i, '')); } catch { return ''; }
}

export interface PageMatch { href: string; title: string; thumbnail?: string }

function titleTerms(value: string) {
  return cleanSearchTerms(value).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .split(/\s+/).filter(Boolean).map(word => word.replace(/^ال(?=.{3})/u, ''));
}

/** A service name takes the visitor straight to its page, in either language. */
export function matchingServices(services: PageMatch[], query: string) {
  const terms = titleTerms(query);
  if (!terms.length) return [];
  return services.filter(page => {
    const slug = page.href.split('/').filter(Boolean).at(-1) ?? '';
    return [page.title, slug].some(label => {
      const labelTerms = titleTerms(label);
      return labelTerms.join(' ') === terms.join(' ') ||
        (terms.length >= 2 && terms.every(term => labelTerms.includes(term)));
    });
  });
}

export function rankByWords(pages: PageMatch[], query: string) {
  const words = cleanSearchTerms(query).toLowerCase().split(' ').filter(w => w.length > 1 && !['the','for','and','near','في','من'].includes(w));
  const ranked = pages.map(page => {
    const text = (page.href + ' ' + page.title).toLowerCase().replace(/-/g, ' ');
    const score = words.reduce((sum, word) => sum + (text.includes(word) ? word.length : 0), 0);
    return { page, score };
  }).filter(match => match.score > 0).sort((a, b) => b.score - a.score);
  const minimum = Math.max(1, Math.ceil((ranked[0]?.score ?? 0) * 0.65));
  return ranked.filter(match => match.score >= minimum).map(match => match.page);
}

export function indexedPath(key: string, ar: boolean) {
  try {
    const url = new URL(key.replace(/^(?:www\.)?wrpdetailing\.ae\//i, '/'), 'https://wrpdetailing.ae');
    if (url.protocol !== 'https:' || !['wrpdetailing.ae','www.wrpdetailing.ae'].includes(url.hostname)) return;
    const base = url.pathname.replace(/^\/ar(?=\/|$)/, '').replace(/\/+$/, '') + '/';
    return (ar ? '/ar' : '') + base;
  } catch { return; }
}
