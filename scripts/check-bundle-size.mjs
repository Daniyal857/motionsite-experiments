#!/usr/bin/env node
// Bundle-size budget (QA). Run after `vite build`: `npm run size`.
// For every built page (dist/index.html, dist/experiments/<slug>/index.html) it follows
// the entry <script type=module> and <link rel=modulepreload> plus every static import
// inside those chunks, sums their gzip sizes, and checks qa/bundle-budget.json.
// Dynamic import() chunks are reported separately (not part of the initial budget).
// Library detection: three.js marks itself with `__THREE__`.
import { readFileSync, existsSync, readdirSync, appendFileSync } from 'node:fs';
import { resolve, dirname, posix } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const budget = JSON.parse(readFileSync(resolve(root, 'qa/bundle-budget.json'), 'utf8'));
const LIBS = { three: /__THREE__/, gsap: /\._gsap\b/ };

if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('dist/index.html not found: run `npm run build` first.');
  process.exit(2);
}

const pages = [{ url: '/', html: resolve(dist, 'index.html') }];
const expDir = resolve(dist, 'experiments');
if (existsSync(expDir)) {
  for (const slug of readdirSync(expDir).sort()) {
    const html = resolve(expDir, slug, 'index.html');
    if (existsSync(html)) pages.push({ url: `/experiments/${slug}/`, slug, html });
  }
}

const gz = new Map();
const gzipSize = (file) => {
  if (!gz.has(file)) gz.set(file, gzipSync(readFileSync(file), { level: 9 }).length);
  return gz.get(file);
};
// URL path ("/assets/x.js" or relative to `from`) -> absolute file in dist.
const toFile = (ref, fromUrl) => resolve(dist, '.' + posix.resolve(posix.dirname(fromUrl), ref));
const toUrl = (file) => '/' + file.slice(dist.length + 1).split('\\').join('/');

const STATIC = /(?:\bimport|\bexport)\s*(?:[\w${},*\s]+?\s*from\s*)?["']([^"']+\.js)["']/g;
const DYNAMIC = /\bimport\(\s*["']([^"']+\.js)["']\s*\)/g;

function analyse(page) {
  const html = readFileSync(page.html, 'utf8');
  const entries = [
    ...html.matchAll(/<script[^>]+type="module"[^>]*src="([^"]+)"/g),
    ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]*href="([^"]+)"/g),
  ].map((m) => toFile(m[1], page.url));
  const initial = new Set();
  const dynamic = new Set();
  const queue = [...entries];
  while (queue.length) {
    const file = queue.pop();
    if (initial.has(file) || !existsSync(file)) continue;
    initial.add(file);
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(STATIC)) queue.push(toFile(m[1], toUrl(file)));
    for (const m of src.matchAll(DYNAMIC)) dynamic.add(toFile(m[1], toUrl(file)));
  }
  for (const f of initial) dynamic.delete(f);
  const sum = (set) => [...set].reduce((n, f) => n + gzipSize(f), 0);
  const libs = Object.keys(LIBS).filter((lib) => [...initial].some((f) => LIBS[lib].test(readFileSync(f, 'utf8'))));
  const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"/g)]
    .map((m) => toFile(m[1], page.url))
    .filter(existsSync);
  return { initialKB: sum(initial) / 1000, dynamicKB: sum(dynamic) / 1000, cssKB: css.reduce((n, f) => n + gzipSize(f), 0) / 1000, files: initial.size, libs };
}

const rows = [];
let failed = 0;
for (const page of pages) {
  const r = analyse(page);
  const rule = budget.pages[page.url] ?? (page.slug && budget.experiments[page.slug]) ?? (page.slug ? budget.experimentDefault : {});
  const problems = [];
  if (rule.maxInitialJsGzipKB != null && r.initialKB > rule.maxInitialJsGzipKB) {
    problems.push(`initial JS ${r.initialKB.toFixed(1)} kB > budget ${rule.maxInitialJsGzipKB} kB`);
  }
  for (const lib of rule.forbid ?? []) if (r.libs.includes(lib)) problems.push(`must not load ${lib}`);
  if (problems.length) failed++;
  rows.push({ page: page.url, ...r, budget: rule.maxInitialJsGzipKB, problems });
}

const fmt = (n) => n.toFixed(1).padStart(7);
const lines = [
  '| page | initial JS gz kB | budget | dynamic JS gz kB | CSS gz kB | libs | result |',
  '|---|---:|---:|---:|---:|---|---|',
  ...rows.map((r) =>
    `| ${r.page} | ${fmt(r.initialKB)} | ${r.budget ?? '-'} | ${fmt(r.dynamicKB)} | ${fmt(r.cssKB)} | ${r.libs.join(', ') || '-'} | ${r.problems.length ? 'FAIL: ' + r.problems.join('; ') : 'ok'} |`,
  ),
];
console.log(lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Bundle size\n\n${lines.join('\n')}\n`);
if (failed) {
  console.error(`\n${failed} page(s) over budget. Budgets: qa/bundle-budget.json`);
  process.exit(1);
}
