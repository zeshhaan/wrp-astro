// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import alpinejs from '@astrojs/alpinejs';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import robotsTxt from 'astro-robots-txt';
import { subsetFaces } from './src/assets/fonts/subsets.mjs';

/**
 * Faces for Astro's local provider (it takes no `main`; FontPreload.astro reads it).
 * @param {Parameters<typeof subsetFaces>[0]} cssVariable
 * @returns {any} the provider's `variants`, never empty
 */
const localFaces = (cssVariable) => subsetFaces(cssVariable).map(({ main, ...face }) => face);

/**
 * Wrap every markdown <table> in a horizontally-scrollable container so wide
 * tables scroll within the content column instead of forcing the whole page
 * to overflow on small screens. Keeps the table's own styling untouched.
 * Self-contained hast walk (no unist-util-visit dependency).
 */
function rehypeWrapTables() {
  return (tree) => {
    const walk = (node) => {
      if (!node || !Array.isArray(node.children)) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (child && child.type === 'element' && child.tagName === 'table') {
          node.children[i] = {
            type: 'element',
            tagName: 'div',
            properties: { className: ['table-scroll'] },
            children: [child],
          };
        } else {
          walk(child);
        }
      }
    };
    walk(tree);
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://wrpdetailing.ae',
  output: 'server',
  trailingSlash: 'always',
  markdown: {
    rehypePlugins: [rehypeWrapTables],
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ar'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    {
      name: 'local-design-lab',
      hooks: {
        'astro:config:setup': ({ command, injectRoute }) => {
          if (command !== 'dev') return;
          for (const file of [
            'index.astro', 'studio/[...page].ts', 'studio/car-viewer.astro',
            'studio/headers/index.astro', 'studio/headers/[...slug].astro',
          ]) {
            const path = file.replace(/\.(astro|ts)$/, '').replace(/(^|\/)index$/, '');
            injectRoute({ pattern: '/design-lab/' + path, entrypoint: './src/dev/design-lab/' + file });
          }
        },
      },
    },
    mdx(),
    sitemap({
      filter: (url) => !['/credits', '/ar/credits'].includes(new URL(url).pathname.replace(/\/$/, '')),
      customPages: [
        'https://wrpdetailing.ae/llms.txt',
        'https://wrpdetailing.ae/llms-full.txt',
      ],
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en-AE',
          ar: 'ar-AE',
        },
      },
    }),
    alpinejs(),
    react(),
    robotsTxt({
      host: 'wrpdetailing.ae',
      sitemap: [
        'https://wrpdetailing.ae/sitemap-index.xml',
      ],
      policy: [
        { userAgent: '*', allow: '/' },
        { userAgent: 'Googlebot', allow: '/' },
        { userAgent: 'Bingbot', allow: '/' },
        { userAgent: 'OAI-SearchBot', allow: '/' },
        { userAgent: 'ChatGPT-User', allow: '/' },
        { userAgent: 'GPTBot', allow: '/' },
        { userAgent: 'PerplexityBot', allow: '/' },
        { userAgent: 'ClaudeBot', allow: '/' },
        { userAgent: 'anthropic-ai', allow: '/' },
        { userAgent: 'Google-Extended', allow: '/' },
      ],
    }),
  ],
  adapter: cloudflare({
    imageService: 'cloudflare-binding',
  }),
  fonts: [
    {
      name: 'Playfair Display',
      cssVariable: '--font-playfair',
      provider: fontProviders.google(),
      weights: [400, 700, 900],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'serif'],
    },
    // Inter, Oswald, Montserrat and the Arabic sans are self-hosted subsets of the same
    // upstream fonts Google Fonts served, cut down to what the site uses by
    // scripts/fonts/subset-fonts.py (rerun it by hand when content needs new characters).
    // One file per script: Latin or Arabic (preloaded), plus Cyrillic and Greek behind
    // unicode-range, downloaded only by pages that show them.
    {
      name: 'Inter',
      cssVariable: '--font-inter',
      provider: fontProviders.local(),
      options: { variants: localFaces('--font-inter') },
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      name: 'Montserrat',
      cssVariable: '--font-montserrat',
      provider: fontProviders.local(),
      options: { variants: localFaces('--font-montserrat') },
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      name: 'Noto Naskh Arabic',
      cssVariable: '--font-noto-naskh',
      provider: fontProviders.google(),
      weights: [400, 700],
      styles: ['normal'],
      subsets: ['arabic'],
      fallbacks: ['serif'],
    },
    {
      // IBM Plex Sans Arabic, renamed: "Plex" is a Reserved Font Name under its OFL, and
      // a subset is a modified version.
      name: 'WRP Sans Arabic',
      cssVariable: '--font-ibm-plex-arabic',
      provider: fontProviders.local(),
      options: { variants: localFaces('--font-ibm-plex-arabic') },
      fallbacks: ['system-ui', 'sans-serif'],
    },
    // ── Studio redesign fonts (src/designs/studio). Loaded only by the Design
    // Lab pages that ask for them via <Font>, so production pages are unaffected.
    {
      name: 'Oswald',
      cssVariable: '--font-oswald',
      provider: fontProviders.local(),
      options: { variants: localFaces('--font-oswald') },
      fallbacks: ['Arial Narrow', 'sans-serif'],
    },
  ],
});
