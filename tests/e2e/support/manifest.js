// The gallery manifest = every experiments/<slug>/meta.json, read synchronously at
// collection time so each experiment gets its own tests with no test edits.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../..');
const dir = resolve(root, 'experiments');

export const experiments = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(resolve(dir, d.name, 'meta.json')))
  .map((d) => {
    const file = resolve(dir, d.name, 'meta.json');
    const meta = JSON.parse(readFileSync(file, 'utf8'));
    return {
      ...meta,
      folder: d.name,
      file: `experiments/${d.name}/meta.json`,
      path: `/experiments/${d.name}/`,
      qa: { times: [2], maxDiffPixelRatio: 0.01, skip: [], reason: '', ...meta.qa },
    };
  })
  .sort((a, b) => a.folder.localeCompare(b.folder));

/** True when the experiment opted out of a check (with qa.reason). */
export const skips = (exp, check) => exp.qa.skip.includes(check);
