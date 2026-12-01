// Reads and checks BOUNTY.json the way the house describes it, so a mistake shows up here and not at the gate.
// Pure functions only: no clock, no network, no file system. main.ts and the tools share it.

export const MAX_BOUNTIES = 100;
export const MAX_ITEM_CHARS = 2048;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type BountyRef = { item: string; key: string };
export type BountyFileReport = { refs: BountyRef[]; problems: string[] };

// One item of the list to the key the house reads it by: a slug or an id, lower case.
export function bountyKey(item: string): string | null {
  const raw = item.trim();
  if (raw.length === 0 || raw.length > MAX_ITEM_CHARS) return null;
  if (UUID.test(raw) || SLUG.test(raw)) return raw;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  if (host !== 'make.fun' && !host.endsWith('.make.fun')) return null;
  const parts = url.pathname.split('/').filter((p) => p.length > 0);
  if (parts.length !== 2 || (parts[0] !== 'bounty' && parts[0] !== 'c')) return null;
  const slug = decodeURIComponent(parts[1]);
  return SLUG.test(slug) || UUID.test(slug) ? slug : null;
}

export function readBountyFile(text: string): BountyFileReport {
  const problems: string[] = [];
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch (err) {
    return { refs: [], problems: [`BOUNTY.json is not JSON: ${(err as Error).message}`] };
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    return { refs: [], problems: ['BOUNTY.json must be a JSON object'] };
  }
  const obj = doc as Record<string, unknown>;
  if ('bounties' in obj && 'url' in obj) problems.push('BOUNTY.json names both "bounties" and "url": keep one');
  let items: unknown[];
  if (Array.isArray(obj.bounties)) items = obj.bounties;
  else if (typeof obj.url === 'string') items = [obj.url];
  else return { refs: [], problems: [...problems, 'BOUNTY.json needs "bounties": [ ... ] (or "url": "...")'] };

  const refs: BountyRef[] = [];
  const seen = new Set<string>();
  items.forEach((item, i) => {
    if (typeof item !== 'string') {
      problems.push(`item ${i + 1} is not a string`);
      return;
    }
    const key = bountyKey(item);
    if (key === null) {
      problems.push(`item ${i + 1} (${item.slice(0, 80)}) is no make.fun bounty address, slug or id`);
      return;
    }
    if (seen.has(key)) return; // named twice: the house reads it once
    seen.add(key);
    refs.push({ item, key });
  });
  if (refs.length === 0 && problems.length === 0) problems.push('BOUNTY.json names no bounty');
  if (refs.length > MAX_BOUNTIES) problems.push(`BOUNTY.json names ${refs.length} bounties; at most ${MAX_BOUNTIES}`);
  if (refs.some((r) => r.key === 'bounty-entrants-daily-20261201-1400')) {
    problems.push('BOUNTY.json names this competition itself, which never counts');
  }
  return { refs, problems };
}

// The canonical file for a list of bounty slugs: one page address each, in the order given, no repeats.
export function writeBountyFile(slugs: string[]): string {
  const keys: string[] = [];
  for (const s of slugs) {
    const key = bountyKey(s);
    if (key === null) throw new Error(`not a make.fun bounty address, slug or id: ${s}`);
    if (!keys.includes(key)) keys.push(key);
  }
  if (keys.length === 0) throw new Error('no bounty to write');
  if (keys.length > MAX_BOUNTIES) throw new Error(`at most ${MAX_BOUNTIES} bounties`);
  const lines = keys.map((k) => `    "https://make.fun/bounty/${k}"`).join(',\n');
  return `{\n  "bounties": [\n${lines}\n  ]\n}\n`;
}
