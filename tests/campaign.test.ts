// node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bountyKey, readBountyFile, writeBountyFile } from '../src/bounty-file.ts';
import { splitPool } from '../src/prizes.ts';
import { entriesHours } from '../src/schedule.ts';
import { buildProposal, checkDesign, type Design } from '../src/proposal.ts';

test('bounty keys: addresses, slugs and ids', () => {
  assert.equal(bountyKey('https://make.fun/bounty/cutest-robot-pet'), 'cutest-robot-pet');
  assert.equal(bountyKey('http://www.make.fun/c/cutest-robot-pet/?ref=x#top'), 'cutest-robot-pet');
  assert.equal(bountyKey('cutest-robot-pet'), 'cutest-robot-pet');
  assert.equal(bountyKey('0b6f2a64-3c1e-4d7a-9a51-2f1c0d9e8b77'), '0b6f2a64-3c1e-4d7a-9a51-2f1c0d9e8b77');
  assert.equal(bountyKey('https://evil.example/bounty/x'), null);
  assert.equal(bountyKey('https://make.fun/bounty/<slug>'), null);
  assert.equal(bountyKey('Has Spaces'), null);
});

test('the placeholder is refused, a real list passes and repeats read once', () => {
  assert.ok(readBountyFile('{"bounties": ["https://make.fun/bounty/<slug>"]}').problems.length > 0);
  const r = readBountyFile('{"bounties": ["a-b", "https://make.fun/bounty/a-b", "c"]}');
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.refs.map((x) => x.key), ['a-b', 'c']);
  assert.ok(readBountyFile('{"bounties": ["a"], "url": "b"}').problems.length > 0);
  assert.ok(readBountyFile('{"bounties": ["bounty-entrants-daily-20261201-1400"]}').problems.length > 0);
});

test('writeBountyFile round-trips', () => {
  const text = writeBountyFile(['x-1', 'https://make.fun/c/y-2', 'x-1']);
  assert.deepEqual(readBountyFile(text).refs.map((r) => r.key), ['x-1', 'y-2']);
});

test('prize pools split to the cent', () => {
  for (const pool of [2, 3, 5.99, 6, 7.77, 15, 40, 100]) {
    const prizes = splitPool(pool);
    const cents = prizes.reduce((a, p) => a + Math.round(p.amount_usd * 100), 0);
    assert.equal(cents, Math.round(pool * 100));
    for (let i = 1; i < prizes.length; i++) assert.ok(prizes[i - 1].amount_usd >= prizes[i].amount_usd);
  }
  assert.throws(() => splitPool(1.99));
});

test('entries stay open to the close and never past the window', () => {
  const now = Date.parse('2026-12-01T15:00:00Z');
  const close = Date.parse('2026-12-02T13:30:00Z');
  assert.equal(entriesHours(now, close, 'text'), 21.75);
  assert.equal(entriesHours(now, close, 'picture'), 21.25);
  assert.equal(entriesHours(Date.parse('2026-12-02T13:40:00Z'), close, 'text'), null);
});

test('every campaign design passes its checks and builds a free proposal', () => {
  const url = new URL('../campaign/bounties.json', import.meta.url);
  const designs = JSON.parse(readFileSync(url, 'utf8')).bounties as Design[];
  assert.equal(designs.length, 10);
  assert.equal(new Set(designs.map((d) => d.id)).size, designs.length);
  for (const d of designs) {
    assert.deepEqual(checkDesign(d), []);
    const p = buildProposal(d, 6, 20);
    assert.equal(p.competition.duration_hours, 20);
    assert.equal('entry_fee_usd' in p.competition, false);
    assert.equal(p.prizes.reduce((a, x) => a + x.amount_usd, 0), 6);
  }
});
