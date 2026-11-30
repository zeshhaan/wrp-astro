/** Build static share photos locally so crawlers never trigger image rendering on the Worker. */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { parse as parseYaml } from 'yaml';
import { createOgCard } from '../src/lib/og.ts';
import pages from '../data/og-pages.json' with { type: 'json' };
import guides from '../data/og-guides.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = join(root, 'public');
const contentDir = join(root, 'src/content');
const logo = await sharp(join(publicDir, 'wrp-logo-white.svg'), { density: 240 })
  .resize({ width: 133 }).png().toBuffer();

async function entries(collection, locale = 'en') {
  const dir = join(contentDir, collection, locale === 'ar' ? 'ar' : '');
  const files = (await readdir(dir)).filter((name) => /\.mdx?$/.test(name));
  return Promise.all(files.map(async (file) => {
    const source = await readFile(join(dir, file), 'utf8');
    const block = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!block) throw new Error(`Missing frontmatter in ${file}`);
    return [file.replace(/\.mdx?$/, ''), parseYaml(block[1])];
  }));
}

async function writeCard(name, photos, caption, brands = []) {
  const images = photos.map(({ src, ...crop }) => ({
    path: src.startsWith('/') ? join(publicDir, src) : join(root, src), ...crop,
  }));
  const out = join(publicDir, 'og', name);
  await mkdir(dirname(out), { recursive: true });
  try {
    await writeFile(out, await createOgCard(images, caption, brands.map((src) => join(publicDir, src))));
  } catch (cause) {
    throw new Error(`Unable to generate ${name}`, { cause });
  }
}

for (const locale of ['en', 'ar']) {
  const prefix = locale === 'ar' ? 'ar/' : '';
  for (const [slug, page] of Object.entries(pages)) {
    await writeCard(`${prefix}${slug}.jpg`, page.photos ?? [], {
      title: page[locale], locale, logo, entrance: page.entrance,
    });
  }

  for (const [slug, service] of await entries('services', locale)) {
    // The wrap result shows the Camaro's matte bonnet. PPF has its own
    // installation photo, so the two services are distinguishable in a chat.
    const photo = slug === 'vehicle-wrapping'
      ? { src: 'assets-src/service-photos/matte-bonnet-styling.jpg', y: 0.86 }
      : { src: service.heroImage };
    const price = service.startingPrice?.toLocaleString(locale === 'ar' ? 'ar-AE-u-nu-arab' : 'en-GB');
    await writeCard(`${prefix}service/${slug}.jpg`, [photo], {
      title: service.title, locale, logo,
      price: price && (locale === 'ar' ? `ابتداءً من ${price} د.إ` : `From AED ${price}`),
    });
  }
}

// Editorial photos have no embedded copy. Both translations can share one
// image, and a post published in only one language still gets its own card.
const posts = [...await entries('blog'), ...await entries('blog', 'ar')];
const customImages = new Set(posts.map(([, post]) => post.socialImage?.src).filter(Boolean));
const rendered = new Set();
for (const [slug, post] of posts) {
  const output = `blog/${slug}.jpg`;
  if (post.socialImage || customImages.has(`/og/${output}`) || rendered.has(slug)) continue;
  const guide = guides[slug];
  const photos = guide?.photos ?? (post.heroImage ? [{ src: post.heroImage }] : []);
  if (photos.length) {
    await writeCard(output, photos, undefined, guide?.brands);
    rendered.add(slug);
  }
}
