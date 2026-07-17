import type { Slide } from "../presentation/types";

/**
 * Snapshot-based undo/redo. We keep whole-deck snapshots because it's simple,
 * correct, and the deck is small. Fine-grained interactions (drag/resize/typing)
 * push exactly one snapshot at the *start* of the interaction so a single drag
 * is one undo step, not one per pixel.
 */

export interface Snapshot {
  slides: Slide[];
  currentSlideId: string;
}

export interface HistoryState {
  past: Snapshot[];
  future: Snapshot[];
}

export const HISTORY_LIMIT = 100;

export function snapshot(slides: Slide[], currentSlideId: string): Snapshot {
  return { slides: structuredClone(slides), currentSlideId };
}

export function pushPast(history: HistoryState, entry: Snapshot): HistoryState {
  const past = [...history.past, entry];
  if (past.length > HISTORY_LIMIT) past.shift();
  // Any new action invalidates the redo stack.
  return { past, future: [] };
}
