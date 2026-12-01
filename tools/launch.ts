// Proposes every file in campaign/proposals/ through make.fun's sponsor flow, using the kit's own command line and
// the account it is signed in as. It never reads a key itself: the makefun CLI holds the sign-in, and the deposit is
// signed by the wallet the person chooses.
//
//   node tools/launch.ts --kit <unpacked kit dir>                 dry run: prints each command
//   node tools/launch.ts --kit <dir> --run                        submit and check each proposal
//   node tools/launch.ts --kit <dir> --run --deposit [--keypair wallet.json]   ... and fund it
//
// Progress is kept in campaign/launch-state.json so a second run picks up where the first stopped.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const TERMS_VERSION = '2026-11-25.draft-7';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { values } = parseArgs({
  options: {
    kit: { type: 'string' },
    run: { type: 'boolean', default: false },
    deposit: { type: 'boolean', default: false },
    keypair: { type: 'string' },
  },
});
if (!values.kit) {
  console.error('usage: node tools/launch.ts --kit <unpacked kit dir> [--run] [--deposit] [--keypair <file>]');
  process.exit(2);
}
const cli = resolve(values.kit, 'cli', 'makefun.mjs');
if (!existsSync(cli)) throw new Error(`no makefun CLI at ${cli}`);

type Step = { proposal?: string; checked?: boolean; deposited?: boolean };
const statePath = join(root, 'campaign', 'launch-state.json');
const state: Record<string, Step> = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {};
const save = () => {
  if (values.run) writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n');
};

function makefun(args: string[]): string {
  const shown = ['node', cli, ...args].join(' ');
  if (!values.run) {
    console.log(`  $ ${shown}`);
    return '';
  }
  const r = spawnSync('node', [cli, ...args], { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] });
  if (r.status !== 0) throw new Error(`failed (${r.status}): ${shown}\n${r.stdout}`);
  return r.stdout;
}

// The proposal id from submit's output: its JSON when it gives one, else the first uuid it prints.
function proposalId(out: string): string {
  try {
    const doc = JSON.parse(out);
    const id = doc.id ?? doc.proposal?.id ?? doc.proposal_id;
    if (typeof id === 'string') return id;
  } catch {
    // not JSON: fall through
  }
  const m = out.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
  if (!m) throw new Error(`no proposal id in:\n${out}`);
  return m[0];
}

const dir = join(root, 'campaign', 'proposals');
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
if (files.length === 0) throw new Error('no proposals: run node tools/build-proposals.ts first');

for (const f of files) {
  const id = f.replace(/\.json$/, '');
  const step = (state[id] ??= {});
  console.log(`${id}:`);
  if (!step.proposal) {
    const out = makefun(['sponsor', 'submit', '--file', join(dir, f), '--json']);
    if (values.run) {
      step.proposal = proposalId(out);
      save();
    }
  }
  const pid = step.proposal ?? '<proposal id>';
  if (!step.checked) {
    makefun(['sponsor', 'check', '--proposal', pid]);
    if (values.run) step.checked = true;
    save();
  }
  if (values.deposit && !step.deposited) {
    const signer = values.keypair ? ['--keypair', values.keypair] : [];
    makefun(['sponsor', 'deposit', '--proposal', pid, ...signer, '--accept-terms', TERMS_VERSION]);
    if (values.run) step.deposited = true;
    save();
  }
}
save();
console.log(values.run ? `state: ${statePath}` : '(dry run: add --run to do it)');
console.log('Once each bounty is listed: node tools/set-bounties.ts <slug> <slug> ...');
