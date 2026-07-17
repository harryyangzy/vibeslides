import type { Manifest, Slide } from "../presentation/types";

/**
 * Thin client for the local save API (see src/server/saveSlide.ts).
 * These write real files into the repo so `git status` shows the change.
 */

async function postJson(url: string, body: unknown): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Save failed (${res.status}): ${detail}`);
  }
}

export async function saveSlideFile(slide: Slide): Promise<void> {
  await postJson(`/api/slides/${encodeURIComponent(slide.id)}`, slide);
}

export async function saveManifest(manifest: Manifest): Promise<void> {
  await postJson("/api/manifest", manifest);
}

export async function deleteSlideFile(id: string): Promise<void> {
  const res = await fetch(`/api/slides/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Delete failed (${res.status}): ${detail}`);
  }
}

/** Upload an image into src/presentation/assets and return the stored filename. */
export async function uploadImage(
  filename: string,
  dataUrl: string,
): Promise<string> {
  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename, dataUrl }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Upload failed (${res.status}): ${detail}`);
  }
  const json = (await res.json()) as { filename: string };
  return json.filename;
}
