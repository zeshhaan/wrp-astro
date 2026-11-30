// Build-time rendering. The Worker only serves the finished 1200 × 630 JPEGs.
import sharp, { type OverlayOptions } from 'sharp';
import { fileURLToPath } from 'node:url';

const WIDTH = 1200;
const HEIGHT = 630;
const GUTTER = 46;
const INK = '#191b20';
const fontDir = new URL('../../assets-src/og-font/', import.meta.url);
// Pango shapes the Arabic with the same font on the developer machine and in CI.
process.env.FONTCONFIG_FILE = fileURLToPath(new URL('fonts.conf', fontDir));
const fontfile = fileURLToPath(new URL('IBMPlexSansArabic-SemiBold.ttf', fontDir));

export interface Photo {
  path: string;
  /** Position within the available crop on each axis, from 0 to 1. */
  x?: number;
  y?: number;
  contain?: boolean;
  background?: string;
}

interface Caption {
  title: string;
  price?: string;
  locale: 'en' | 'ar';
  logo: Buffer;
  entrance?: boolean;
}

async function panel(photo: Photo, width: number) {
  const source = sharp(photo.path).autoOrient();
  if (photo.contain) {
    const background = photo.background ?? INK;
    return source.resize(width, HEIGHT, { fit: 'contain', background })
      .flatten({ background }).png().toBuffer();
  }
  const { width: w, height: h } = (await source.metadata()).autoOrient;
  const scale = Math.min(w / width, h / HEIGHT);
  const cutW = Math.round(width * scale);
  const cutH = Math.round(HEIGHT * scale);
  return source.extract({
    width: cutW, height: cutH,
    left: Math.round((w - cutW) * (photo.x ?? 0.5)),
    top: Math.round((h - cutH) * (photo.y ?? 0.5)),
  }).resize(width, HEIGHT).removeAlpha().png().toBuffer();
}

async function lettering(text: string, size: number, maxWidth: number, locale: string) {
  const escaped = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const direction = locale === 'ar' ? '\u200f' : '';
  const { data, info } = await sharp({ text: {
    text: `<span lang="${locale}" foreground="white">${direction}${escaped}</span>`,
    font: `IBM Plex Sans Arabic SemiBold ${size}`, fontfile, dpi: 72, rgba: true,
  } }).png().toBuffer({ resolveWithObject: true });
  if (info.width <= maxWidth) return { input: data, width: info.width, height: info.height };
  const resized = await sharp(data).resize({ width: maxWidth }).png().toBuffer({ resolveWithObject: true });
  return { input: resized.data, width: resized.info.width, height: resized.info.height };
}

const scrim = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><linearGradient id="s" x2="0" y2="1" gradientUnits="objectBoundingBox">
    <stop offset="0" stop-color="#090b0f" stop-opacity="0"/>
    <stop offset=".63" stop-color="#090b0f" stop-opacity="0"/>
    <stop offset=".79" stop-color="#090b0f" stop-opacity=".42"/>
    <stop offset="1" stop-color="#090b0f" stop-opacity=".95"/>
  </linearGradient></defs><rect width="1200" height="630" fill="url(#s)"/>
</svg>`);

export async function createOgCard(photos: Photo[], caption?: Caption, brands: string[] = []) {
  const base = sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: INK } });
  const gap = photos.length > 1 ? 4 : 0;
  const width = Math.floor((WIDTH - gap * (photos.length - 1)) / Math.max(1, photos.length));
  const overlays: OverlayOptions[] = await Promise.all(photos.map(async (photo, index) => ({
    input: await panel(photo, width), left: index * (width + gap), top: 0,
  })));

  if (caption) {
    const { locale, entrance, title, price } = caption;
    const rtl = locale === 'ar';
    // The contact photograph already has the studio's illuminated sign. Its
    // empty upper-left sky leaves both the entrance and the cars unobstructed.
    const label = await lettering(title, entrance ? 49 : 62, entrance ? 515 : 930, locale);
    const textLeft = (w: number) => rtl ? WIDTH - GUTTER - w : GUTTER;
    if (entrance) {
      overlays.push({ input: label.input, left: rtl ? GUTTER + 515 - label.width : GUTTER, top: 45 });
    } else {
      if (photos.length) overlays.push({ input: scrim, left: 0, top: 0 });
      const bottom = photos.length ? HEIGHT - 34 : 370;
      const detail = price ? await lettering(price, 26, 450, locale) : undefined;
      overlays.push({
        input: label.input, left: textLeft(label.width),
        top: bottom - label.height - (detail ? detail.height + 10 : 0),
      });
      if (detail) overlays.push({ input: detail.input, left: textLeft(detail.width), top: bottom - detail.height });
      const logoLeft = photos.length
        ? (rtl ? GUTTER : WIDTH - GUTTER - 133)
        : textLeft(133);
      overlays.push({ input: caption.logo, left: logoLeft, top: photos.length ? HEIGHT - 86 : 235 });
    }
  }

  if (brands.length) {
    const stripHeight = 114;
    const strip = sharp({ create: { width: WIDTH, height: stripHeight, channels: 3, background: '#ffffff' } });
    const slot = WIDTH / brands.length;
    const marks = await Promise.all(brands.map(async (path, i) => {
      const { data, info } = await sharp(path).resize({ width: 245, height: 62, fit: 'inside' })
        .png().toBuffer({ resolveWithObject: true });
      return { input: data, left: Math.round(slot * (i + 0.5) - info.width / 2), top: Math.round((stripHeight - info.height) / 2) };
    }));
    overlays.push({ input: await strip.composite(marks).png().toBuffer(), left: 0, top: HEIGHT - stripHeight });
  }

  return base.composite(overlays).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
}
