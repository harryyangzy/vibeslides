import type { Slide, SlideElement } from "../presentation/types";

/** Small helpers for working with the current selection. */

export function findElement(
  slide: Slide | undefined,
  elementId: string | null,
): SlideElement | undefined {
  if (!slide || !elementId) return undefined;
  return slide.elements.find((el) => el.id === elementId);
}

/** Generate a short, unique-ish id for a new element or slide. */
export function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Given an existing set of slide ids, produce the next numbered slide id like
 * "06-untitled". Keeps files sortable and readable in the repo.
 */
export function nextSlideId(existingIds: string[], base = "slide"): string {
  let max = 0;
  for (const id of existingIds) {
    const m = /^(\d+)-/.exec(id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  const num = String(max + 1).padStart(2, "0");
  return `${num}-${base}`;
}
