// Writes BOUNTY.json from the listed bounties' slugs, addresses or ids, then reads it back the way main.ts does.
//
//   node tools/set-bounties.ts judge-laugh-monday-x1y2 https://make.fun/bounty/cutest-robot-pet-a7 ...

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readBountyFile, writeBountyFile } from '../src/bounty-file.ts';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'BOUNTY.json');
const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('usage: node tools/set-bounties.ts <slug | https://make.fun/bounty/<slug> | id> ...');
  process.exit(2);
}
writeFileSync(file, writeBountyFile(args));
const report = readBountyFile(readFileSync(file, 'utf8'));
for (const p of report.problems) console.error(`warning: ${p}`);
console.log(`BOUNTY.json names ${report.refs.length} bounties: ${report.refs.map((r) => r.key).join(', ')}`);
