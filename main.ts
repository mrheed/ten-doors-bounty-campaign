// Ten Doors: the program the grader runs (Node 22, standard library only, no network, no clock).
//
// The entry is the bounties themselves; this program hands their list to the house by copying BOUNTY.json from the
// repository root to the output directory, byte for byte, so both runs write the same bytes. Before it copies, it
// reads the list with src/bounty-file.ts and says on stderr what the gate would refuse, which is only advice: the
// copy always happens when the file exists.
//
// Outside the grader's container MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readBountyFile } from './src/bounty-file.ts';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

let bytes: Buffer;
try {
  bytes = readFileSync(join(botDir, 'BOUNTY.json'));
} catch (err) {
  console.error(`BOUNTY.json could not be read from ${botDir}: ${(err as Error).message}`);
  process.exit(1);
}

const report = readBountyFile(bytes.toString('utf8'));
for (const problem of report.problems) console.error(`warning: ${problem}`);

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'BOUNTY.json'), bytes);
