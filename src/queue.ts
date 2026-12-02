import { logged, type Happened } from './history';
import type { Item } from './list-model';

// Changes the user made that Mealie has not confirmed yet. They are shown at once (overlay), kept
// across restarts, and replayed in order when there is a connection (play).

export type Op =
  /** `log`: what this change adds to the entry's history (src/history.ts) */
  | { kind: 'patch'; listId: string; itemId: string; patch: Partial<Item>; log?: Happened[] }
  | { kind: 'add'; listId: string; itemId: string; item: Item }
  /** `hold`: not to be sent before this moment (ms), so that the removal can still be taken back */
  | { kind: 'remove'; listId: string; itemId: string; hold?: number };

/** A removal that is still waiting to be taken back. It is shown as done, but Mealie has not heard of it. */
export const held = (op: Op, now = Date.now()) => op.kind === 'remove' && (op.hold ?? 0) > now;

/** Thrown by a Remote when Mealie cannot be reached; the change then stays queued. */
export class Offline extends Error {}

/**
 * An entry with a change applied. Its history is never taken from the change: it is the entry's own, as it is
 * now, with what the change adds to it. So two people's taps on the same entry both stay in it.
 */
function changed(item: Item, op: Extract<Op, { kind: 'patch' }>): Item {
  const next = { ...item, ...op.patch };
  return op.log?.length || op.patch.extras ? { ...next, extras: logged(next.extras, op.log ?? [], item.extras) } : next;
}

export interface Remote {
  /** null when the entry no longer exists */
  get(itemId: string): Promise<Item | null>;
  put(item: Item): Promise<void>;
  post(item: Item): Promise<void>;
  del(itemId: string): Promise<void>;
}

/**
 * Send one queued change. Mealie can only replace an entry as a whole, so a change is applied to the
 * entry as it is in Mealie now: what somebody else changed in the meantime is kept.
 * 'retry' means no connection; anything else, including a refusal by Mealie, is final.
 */
export async function play(op: Op, remote: Remote): Promise<'done' | 'retry'> {
  try {
    if (op.kind === 'add') await remote.post(op.item);
    else if (op.kind === 'remove') await remote.del(op.itemId);
    else {
      const current = await remote.get(op.itemId);
      if (current) await remote.put(changed(current, op));
    }
    return 'done';
  } catch (error) {
    return error instanceof Offline ? 'retry' : 'done';
  }
}

/** Add a change to the queue, folding it into an earlier unsent change to the same entry where possible. */
export function enqueue(queue: Op[], op: Op): Op[] {
  const last = queue.findLastIndex(o => o.itemId === op.itemId);
  const previous = last >= 0 ? queue[last]! : undefined;
  const replace = (next: Op | null) => [...queue.slice(0, last), ...(next ? [next] : []), ...queue.slice(last + 1)];
  if (previous?.kind === 'add' && op.kind === 'patch') return replace({ ...previous, item: changed(previous.item, op) });
  if (previous?.kind === 'add' && op.kind === 'remove') return replace(null);
  if (previous?.kind === 'patch' && op.kind === 'patch') {
    const log = [...(previous.log ?? []), ...(op.log ?? [])];
    return replace({ ...previous, patch: { ...previous.patch, ...op.patch }, ...(log.length ? { log } : {}) });
  }
  return [...queue, op];
}

/** A list as the user should see it: Mealie's state with the queued changes on top. */
export function overlay<L extends { id: string; listItems: Item[] }>(list: L, queue: Op[]): L {
  let items = list.listItems;
  for (const op of queue) {
    if (op.listId !== list.id) continue;
    if (op.kind === 'patch') items = items.map(i => (i.id === op.itemId ? changed(i, op) : i));
    else if (op.kind === 'remove') items = items.filter(i => i.id !== op.itemId);
    else if (!items.some(i => i.id === op.itemId)) items = [...items, op.item];
  }
  return { ...list, listItems: items };
}
