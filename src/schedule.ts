// How long a bounty's entries can stay open so they cover the rest of the most-entrants window.
// Only entrants who enter before the competition's deadline count, so entries should stay open right up to it,
// and a self-set-up judged bounty only opens after make.fun has prepared its judge.

export const WINDOW_OPEN = Date.parse('2026-12-01T14:00:00Z');
export const WINDOW_CLOSE = Date.parse('2026-12-02T14:00:00Z');
export const SETUP_LEAD_MINUTES = { text: 35, picture: 65 } as const; // limits.self_setup_lead_minutes
export const MIN_ENTRIES_HOURS = 0.25; // limits.min_entries_hours

export type Kind = keyof typeof SETUP_LEAD_MINUTES;

// Entries hours from an expected opening (now plus the setup lead) to closeBy, in whole quarter hours, or null when
// the bounty could no longer open inside the window.
export function entriesHours(nowMs: number, closeByMs: number, kind: Kind): number | null {
  const opensAt = nowMs + SETUP_LEAD_MINUTES[kind] * 60_000;
  if (opensAt > WINDOW_CLOSE) return null;
  const hours = Math.floor(((closeByMs - opensAt) / 3_600_000) * 4) / 4;
  return Math.max(MIN_ENTRIES_HOURS, hours);
}
