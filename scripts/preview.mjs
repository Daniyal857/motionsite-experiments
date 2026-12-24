// Preview checker for Vercel deployments of this repo.
//   node scripts/preview.mjs status [branch]        latest deployment per branch (readyState, URL)
//   node scripts/preview.mjs wait <branch>           wait until the branch's latest deployment is READY or fails
//   node scripts/preview.mjs get <url-or-path>       fetch a page through Deployment Protection (prints status + title)
//   node scripts/preview.mjs shot <url> <out.png>    screenshot a protected preview with Playwright (?webgl advised)
//
// Run with NODE_USE_ENV_PROXY=1 behind an HTTPS proxy (npm run preview:check does).
// Needs api.vercel.com access. In cloud sessions the proxy injects the token, so the
// placeholder below is replaced in flight; elsewhere set VERCEL_TOKEN.
// The Protection Bypass for Automation secret is read from the Vercel API at run time and
// sent only as a request header. It is never printed or written to disk.
const PROJECT = 'prj_nUL8ipN3C9XKmZbZ8uMhvCrbyuOs';
const TOKEN = process.env.VERCEL_TOKEN ?? 'proxyinjected0000000000';
const api = async (path, init = {}) => {
  const res = await fetch(`https://api.vercel.com${path}`, { ...init, headers: { Authorization: `Bearer ${TOKEN}`, ...init.headers } });
  const body = await res.json();
  if (!res.ok) throw new Error(`${path}: ${body.error?.message ?? res.status}`);
  return body;
};

async function bypassSecret() {
  const p = await api(`/v9/projects/${PROJECT}`);
  const entry = Object.entries(p.protectionBypass ?? {}).find(([, v]) => v.scope === 'automation-bypass');
  if (!entry) throw new Error('no Protection Bypass for Automation secret on the project');
  return entry[0];
}

async function deployments(branch) {
  const { deployments } = await api(`/v6/deployments?projectId=${PROJECT}&limit=40`);
  return deployments.filter((d) => !branch || d.meta?.githubCommitRef === branch);
}

const fmt = (d) =>
  `${d.state.padEnd(9)} ${(d.meta?.githubCommitRef ?? '?').padEnd(36)} ${(d.meta?.githubCommitSha ?? '').slice(0, 7)} https://${d.url}  ${new Date(d.created).toISOString()}`;

const [cmd, arg, out] = process.argv.slice(2);
if (cmd === 'status') {
  const seen = new Set();
  for (const d of await deployments(arg)) {
    const ref = d.meta?.githubCommitRef;
    if (seen.has(ref)) continue;
    seen.add(ref);
    console.log(fmt(d));
  }
} else if (cmd === 'wait') {
  for (let i = 0; i < 90; i++) {
    const [d] = await deployments(arg);
    if (d && ['READY', 'ERROR', 'CANCELED'].includes(d.state)) {
      console.log(fmt(d));
      process.exit(d.state === 'READY' ? 0 : 1);
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
  console.log('timed out');
  process.exit(1);
} else if (cmd === 'get') {
  const res = await fetch(arg, { headers: { 'x-vercel-protection-bypass': await bypassSecret() }, redirect: 'manual' });
  const html = res.status === 200 ? await res.text() : '';
  console.log(res.status, html.match(/<title>(.*?)<\/title>/)?.[1] ?? '');
  process.exit(res.status === 200 ? 0 : 1);
} else if (cmd === 'shot') {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    extraHTTPHeaders: { 'x-vercel-protection-bypass': await bypassSecret(), 'x-vercel-set-bypass-cookie': 'true', 'x-vercel-skip-toolbar': '1' },
  });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(arg);
  await page.waitForSelector('html[data-lab-ready]', { state: 'attached', timeout: 90_000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: out ?? 'preview.png' });
  console.log('ready:', await page.evaluate(() => document.documentElement.dataset.labReady), 'errors:', errors.length ? errors : 'none');
  await browser.close();
} else {
  console.log('usage: node scripts/preview.mjs status [branch] | wait <branch> | get <url> | shot <url> <out.png>');
}
