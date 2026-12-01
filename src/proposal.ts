// Turns one design from campaign/bounties.json into a make.fun sponsor proposal (version 1, custom judged brief),
// the file `makefun sponsor submit --file` takes. Free to enter: an entry fee only ever keeps people out.

import { splitPool, type Prize } from './prizes.ts';
import type { Kind } from './schedule.ts';

export type Design = {
  id: string;
  door: string;
  crowd: string;
  kind: Kind;
  title: string;
  summary: string;
  description: string;
  brief: string;
  skills: string[];
};

export type Proposal = {
  version: 1;
  competition: {
    title: string;
    summary: string;
    description: string;
    rules: string;
    category: string;
    skills: string[];
    duration_hours: number;
  };
  scoring: { custom: { brief: string; examples: null } };
  submission_rule: { max_per_day: number; max_total: number; strategy_note_required: false };
  prizes: Prize[];
};

const ENTRY_NOUN: Record<Kind, string> = { text: 'one text', picture: 'one picture' };

export function checkDesign(d: Design): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.id)) out.push(`${d.id}: id must be a slug`);
  if (d.kind !== 'text' && d.kind !== 'picture') out.push(`${d.id}: kind must be text or picture`);
  if (d.title.length < 10 || d.title.length > 80) out.push(`${d.id}: title must be 10 to 80 characters`);
  if (d.summary.length > 160) out.push(`${d.id}: summary over 160 characters`);
  if (d.brief.length < 200) out.push(`${d.id}: brief too short for make.fun to read a judge from`);
  if (/\b(random|lottery|raffle|draw lots)\b/i.test(d.brief + d.description)) {
    out.push(`${d.id}: chance is not allowed in a bounty's words`);
  }
  return out;
}

export function buildProposal(d: Design, poolUsd: number, durationHours: number): Proposal {
  const prizes = splitPool(poolUsd);
  const paid = prizes.map((p) => `${ordinal(p.place)} $${p.amount_usd.toFixed(2)}`).join(', ');
  return {
    version: 1,
    competition: {
      title: d.title,
      summary: d.summary,
      description: `${d.description}\n\n## Prizes\nFree to enter. ${paid}.`,
      rules: [
        '## Entry',
        `Each entry is ${ENTRY_NOUN[d.kind]}, made by the entrant or the entrant's agent for this bounty. At most three entries each.`,
        '',
        '## Scoring',
        'make.fun sets up an AI judge from the scoring brief and ranks every final entry with it after the deadline. An exact tie goes to the earlier entry.',
        '',
        '## Not allowed',
        "- Someone else's work, or a known joke, story, character, flag or brand passed off as new.",
        '- Hateful, sexual or violent content, or anything about a real private person.',
      ].join('\n'),
      category: 'Growth',
      skills: d.skills,
      duration_hours: durationHours,
    },
    scoring: { custom: { brief: d.brief, examples: null } },
    submission_rule: { max_per_day: 3, max_total: 3, strategy_note_required: false },
    prizes,
  };
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${s}`;
}
