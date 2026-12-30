import { api } from "./client";
import { drills } from "./drills";
import type { Amounts } from "./types";

// The unfinished training survives a reload. One already sent and not confirmed waits even after the game is closed: a child
// who saved without a signal must not lose it. A PIN never enters this storage.
export interface TrainingDraft {
  /** The day the numbers were typed on. */
  day: string;
  /** What stands in each drill's field, by the drill's key. */
  values: Record<string, string>;
  /** Set once the training was sent: a retry carries the same id, so it is stored exactly once. */
  requestId: string | null;
}

const key = (playerId: string) => "vyzva:trenink:" + playerId;
export const emptyDraft = (day: string): TrainingDraft => ({ day, values: {}, requestId: null });
export const hasNumbers = (draft: TrainingDraft) => Object.values(draft.values).some(v => Number(v) > 0);

export const amountsOf = (values: TrainingDraft["values"]): Amounts => Object.fromEntries(drills.map(d => [d.key, Number(values[d.key] || 0)]));

function read(storage: Storage, playerId: string): TrainingDraft | null {
  const draft = JSON.parse(storage.getItem(key(playerId)) || "null");
  return typeof draft?.day === "string" && draft.values && typeof draft.values === "object" &&
    Object.values(draft.values).every(v => typeof v === "string") &&
    (draft.requestId === null || typeof draft.requestId === "string") ? draft : null;
}

export function loadDraft(playerId: string, day: string): TrainingDraft {
  try {
    const mine = read(sessionStorage, playerId), waiting = mine ? null : read(localStorage, playerId);
    if (waiting) sessionStorage.setItem(key(playerId), JSON.stringify(waiting)); // now it is this window's
    return mine ?? waiting ?? emptyDraft(day);
  } catch { /* Storage may be disabled in a private window. */ }
  return emptyDraft(day);
}

export function saveDraft(playerId: string, draft: TrainingDraft | null) {
  try {
    const before = read(sessionStorage, playerId);
    if (draft) sessionStorage.setItem(key(playerId), JSON.stringify(draft));
    else sessionStorage.removeItem(key(playerId));
    if (draft?.requestId) localStorage.setItem(key(playerId), JSON.stringify(draft));
    // Only this window's own: a training sent from another one may still be waiting there.
    else if (before?.requestId && before.requestId === read(localStorage, playerId)?.requestId) localStorage.removeItem(key(playerId));
  } catch { /* The form still works from memory. */ }
}

/** Sends the waiting training from a screen without the form. A refusal is left for the form, which explains it. */
export async function sendWaiting(playerId: string, today: string) {
  const { requestId, day, values } = loadDraft(playerId, today);
  if (!requestId) return;
  try {
    await api("/api/training", { id: requestId, expected_player_id: playerId, expected_day: day, amounts: amountsOf(values) });
    saveDraft(playerId, null);
  } catch { /* It keeps waiting. */ }
}
