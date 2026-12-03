#!/usr/bin/env node
// Fetch the public ratings and reviews for the Velox Editor Gumroad product and
// write them to reviews.json, which the homepage renders.
//
// Run by .github/workflows/reviews.yml on a schedule. No dependencies: needs
// Node 18+ for the global fetch. Only rewrites reviews.json when the reviews
// themselves changed, so the workflow commits nothing on quiet days.
//
// Usage: node scripts/fetch-reviews.mjs [output path]

import { readFile, writeFile } from 'node:fs/promises';

const PRODUCT_URL = 'https://kcfresh53.gumroad.com/l/nskade';
const REVIEWS_URL = 'https://gumroad.com/product_reviews';
const OUT = process.argv[2] ?? new URL('../reviews.json', import.meta.url).pathname;
const MAX_PAGES = 50;
const HEADERS = { 'User-Agent': 'velox-site-reviews/1.0', Accept: 'text/html,application/json' };

function decodeEntities(s) {
  return s
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, '&');
}

async function getText(url) {
  const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

// The product page embeds its props as JSON in a data-page attribute.
async function getProduct() {
  const html = await getText(PRODUCT_URL);
  const m = html.match(/data-page="([^"]*)"/);
  if (!m) throw new Error('Could not find product data on the Gumroad page');
  const product = JSON.parse(decodeEntities(m[1]))?.props?.product;
  if (!product?.id) throw new Error('Gumroad product data has no id');
  return product;
}

function clean(text, max = 2000) {
  if (typeof text !== 'string') return '';
  return text.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}

function normalise(r) {
  const rating = Math.max(0, Math.min(5, Math.round(Number(r.rating) || 0)));
  return {
    id: String(r.id ?? ''),
    rating,
    message: clean(r.message),
    name: clean(r.rater?.name, 80),
    avatar_url: typeof r.rater?.avatar_url === 'string' && r.rater.avatar_url.startsWith('https://') ? r.rater.avatar_url : null,
    response: clean(r.response?.message) || null,
  };
}

async function getReviews(productId) {
  const reviews = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = `${REVIEWS_URL}?product_id=${encodeURIComponent(productId)}&page=${page}`;
    const data = JSON.parse(await getText(url));
    for (const r of data.reviews ?? []) reviews.push(normalise(r));
    const pages = Number(data.pagination?.pages) || 1;
    if (page >= pages) break;
  }
  return reviews.filter((r) => r.rating >= 1);
}

async function main() {
  const product = await getProduct();
  const ratings = product.ratings ?? { count: 0, average: 0, percentages: [0, 0, 0, 0, 0] };
  const reviews = await getReviews(product.id);

  const next = {
    product_url: PRODUCT_URL,
    rating: {
      count: Number(ratings.count) || 0,
      average: Math.round((Number(ratings.average) || 0) * 10) / 10,
      percentages: Array.isArray(ratings.percentages) ? ratings.percentages : [0, 0, 0, 0, 0],
    },
    reviews,
  };

  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* first run */ }
  if (previous) {
    const { updated_at, ...rest } = previous;
    if (JSON.stringify(rest) === JSON.stringify(next)) {
      console.log(`No change: ${next.rating.count} rating(s), ${reviews.length} review(s).`);
      return;
    }
  }

  await writeFile(OUT, JSON.stringify({ updated_at: new Date().toISOString(), ...next }, null, 2) + '\n');
  console.log(`Updated ${OUT}: ${next.rating.count} rating(s), average ${next.rating.average}, ${reviews.length} review(s).`);
}

main().catch((err) => {
  console.error(`fetch-reviews failed: ${err.message}`);
  process.exit(1);
});
