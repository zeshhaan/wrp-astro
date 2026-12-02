// Select a published passage from AI Search when the generation model is unavailable.
type Chunk = { score: number; text: string; item: { key: string } };
const common = new Set('what how why when where does have with this that from about your into them wrp and the are can for مع على كيف لماذا هل التي في من وما يتم'.split(' '));

function words(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\d]+/gu, ' ').trim().split(/\s+/)
    .map(word => word.replace(/^(?:وال|بال|لل|ال)(?=.{3})/u, ''))
    .filter(word => word.length > 2 && !common.has(word));
}

export function findExcerpt(chunks: Chunk[], question: string, locale: 'en' | 'ar') {
  const terms = new Set(words(question));
  let best: { answer: string; href: string; score: number } | undefined;
  for (const chunk of chunks) {
    const url = URL.parse(chunk.item.key);
    if (!url || url.origin !== 'https://wrpdetailing.ae' || !/^\/(?:ar\/)?(?:services|blog)\/[a-z0-9-]+\/$/.test(url.pathname)) continue;
    if ((locale === 'ar') !== url.pathname.startsWith('/ar/')) continue;
    let heading = '';
    const content = chunk.text.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
    for (const line of content.split('\n')) {
      if (/^#{1,6}\s/.test(line)) { heading = line; continue; }
      const answer = line.trim().replace(/^>\s*/, '').replace(/\*\*/g, '');
      if (answer.length < 45 || answer.length > 950 || /https?:|[<>|\[\]]|^[-*#]/.test(answer)) continue;
      if ((locale === 'ar') !== /[\u0600-\u06ff]/.test(answer)) continue;
      // Service prices come from the vehicle-aware quote catalogue.
      if (/(?:\bAED\b|درهم|د\.?إ)/i.test(answer)) continue;
      const body = new Set(words(answer));
      const header = new Set(words(heading));
      let matches = 0;
      for (const term of terms) matches += (body.has(term) ? 2 : 0) + (header.has(term) ? 1 : 0);
      if (!matches) continue;
      const score = matches + chunk.score;
      if (!best || score > best.score) best = { answer, href: url.pathname, score };
    }
  }
  return best && { answer: best.answer, href: best.href };
}
