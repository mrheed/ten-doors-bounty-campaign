// Writes one sponsor proposal per design into campaign/proposals/, sized to the budget and timed to the window.
//
//   node tools/build-proposals.ts [--budget 60] [--only id,id] [--now 2026-12-01T15:00:00Z]
//
// --budget is the total USD across the chosen bounties, split evenly (each at least make.fun's $2 minimum).
// --now fixes the clock, for a repeatable build; by default it is the real time, since the entries window runs
// from when make.fun opens each bounty to the campaign's close_by.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { buildProposal, checkDesign, type Design } from '../src/proposal.ts';
import { MIN_POOL_USD } from '../src/prizes.ts';
import { entriesHours, WINDOW_CLOSE } from '../src/schedule.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { values } = parseArgs({
  options: {
    budget: { type: 'string', default: '60' },
    only: { type: 'string' },
    now: { type: 'string' },
  },
});

const campaign = JSON.parse(readFileSync(join(root, 'campaign', 'bounties.json'), 'utf8')) as {
  close_by: string;
  bounties: Design[];
};
const only = values.only ? new Set(values.only.split(',').map((s) => s.trim())) : null;
const designs = campaign.bounties.filter((d) => !only || only.has(d.id));
if (designs.length === 0) throw new Error('no design chosen');

const problems = designs.flatMap(checkDesign);
if (problems.length > 0) {
  for (const p of problems) console.error(p);
  process.exit(1);
}

const budget = Number(values.budget);
const pool = Math.floor((budget / designs.length) * 100) / 100;
if (!(pool >= MIN_POOL_USD)) {
  console.error(`$${budget} over ${designs.length} bounties is under $${MIN_POOL_USD} each: raise --budget or use --only`);
  process.exit(1);
}

const now = values.now ? Date.parse(values.now) : Date.now();
const closeBy = Math.min(Date.parse(campaign.close_by), WINDOW_CLOSE);
const outDir = join(root, 'campaign', 'proposals');
mkdirSync(outDir, { recursive: true });

for (const d of designs) {
  const hours = entriesHours(now, closeBy, d.kind);
  if (hours === null) {
    console.error(`${d.id}: too late, it could not open before the window closes; skipped`);
    continue;
  }
  const file = join(outDir, `${d.id}.json`);
  writeFileSync(file, JSON.stringify(buildProposal(d, pool, hours), null, 2) + '\n');
  console.log(`${d.id.padEnd(22)} ${d.kind.padEnd(8)} $${pool.toFixed(2)} pool, entries ${hours} h  -> ${file}`);
}
