// The site moved to https://daniyal857.github.io/lab/. This turns the built pages here into signposts:
// each keeps its title and share picture (old posts still show their card) and sends visitors on,
// with whatever was in the address. Run after `npm run build`.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const NEW = 'https://daniyal857.github.io/lab/';
const dist = resolve(import.meta.dirname, '../dist');
const pages = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? pages(join(dir, f)) : f.endsWith('.html') ? [join(dir, f)] : []));
const signpost = (to, head) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
${head}
    <link rel="canonical" href="${to}" />
    <script>location.replace(${JSON.stringify(to)} + location.search + location.hash);</script>
    <noscript><meta http-equiv="refresh" content="0; url=${to}" /></noscript>
    <style>body { font: 1.125rem/1.5 system-ui, sans-serif; color: #E8EAED; background: #0B0D10; display: grid; place-items: center; min-height: 90vh; } a { color: #7CF2C8; }</style>
  </head>
  <body><p>This page has moved to <a href="${to}">${to.replace('https://', '')}</a></p></body>
</html>
`;
for (const file of pages(dist)) {
  const slug = relative(dist, file).match(/experiments\/([^/]+)\//)?.[1] ?? '';
  const to = NEW + (slug && `${slug}/`);
  const html = readFileSync(file, 'utf8');
  const head = [html.match(/<title>.*?<\/title>/)[0], ...html.matchAll(/<meta (?:name="(?:description|author|twitter:[a-z]+)"|property="og:[a-z:]+")[^>]*>/g)].map((m) => `    ${Array.isArray(m) ? m[0] : m}`).join('\n').replace(/(og:url" content=")[^"]*/, `$1${to}`);
  writeFileSync(file, signpost(to, head));
}
writeFileSync(join(dist, '404.html'), signpost(NEW, '    <title>Motionsite Experiments has moved</title>'));
console.log('signposts to', NEW);
