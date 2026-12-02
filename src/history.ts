// Who put an entry on the list and who checked it off, and when: kept with the entry itself in Mealie, in its
// `extras`, so every device of the household reads the same. It reaches a week back. An entry that is deleted
// takes its history along; that is the price for not rewriting a whole list on every tap.
// Mealie keeps extras as text, so the events are one JSON text: [[seconds, who, what], …], oldest first.

export type Did = 'add' | 'check' | 'back';
export interface Happened { at: number; by: string; did: Did }

const KEY = 'duook_log', WEEK = 7 * 24 * 3600, MOST = 20;
type Extras = Record<string, unknown> | null | undefined;
const seconds = () => Math.floor(Date.now() / 1000);

/** What happened to an entry within the last week, oldest first. Anything unreadable counts as nothing. */
export function eventsOf(extras: Extras, now = seconds()): Happened[] {
  let rows: unknown;
  try { rows = JSON.parse(String(extras?.[KEY] ?? '[]')); } catch { return []; }
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is [number, string, Did] => Array.isArray(row) && typeof row[0] === 'number' && typeof row[1] === 'string' && ['add', 'check', 'back'].includes(row[2]))
    .map(([at, by, did]) => ({ at, by, did }))
    .filter(event => event.at > now - WEEK);
}

/**
 * `extras` with `events` added to the history found in `from`: by default its own, or that of the entry as Mealie
 * has it now, so what somebody else did meanwhile stays. Older than a week, or more than a handful, falls away.
 */
export function logged(extras: Extras, events: Happened[], from: Extras = extras, now = seconds()): Record<string, unknown> {
  const all = [...eventsOf(from, now), ...events].slice(-MOST);
  const { [KEY]: _, ...rest } = extras ?? {};
  return all.length ? { ...rest, [KEY]: JSON.stringify(all.map(event => [event.at, event.by, event.did])) } : rest;
}

/** Something that happens now. */
export const happens = (did: Did, by: string): Happened => ({ at: seconds(), by, did });
