import type { Manifest, Slide } from "./types";
import manifestJson from "./manifest.json";

/**
 * Loads the deck from files at build/dev time.
 *
 * Slides live in individual JSON files (one per slide → fewer Git conflicts),
 * and manifest.json controls their order. We eagerly import every slide file
 * and every asset, then resolve them through small lookup maps. When the local
 * save API writes a file, Vite's HMR re-runs this and the editor updates.
 */

const manifest = manifestJson as Manifest;

// Eagerly import every slide JSON. Keys look like "./slides/01-opening.json".
const slideModules = import.meta.glob<{ default: Slide }>("./slides/*.json", {
  eager: true,
});

const slidesById = new Map<string, Slide>();
for (const [filePath, mod] of Object.entries(slideModules)) {
  const idFromFile = filePath.replace("./slides/", "").replace(".json", "");
  const slide = (mod as { default: Slide }).default;
  slidesById.set(slide.id ?? idFromFile, slide);
}

// Eagerly import every asset URL so images resolve by filename.
const assetModules = import.meta.glob<string>("./assets/*", {
  eager: true,
  query: "?url",
  import: "default",
});

const assetUrlByName = new Map<string, string>();
for (const [filePath, url] of Object.entries(assetModules)) {
  const name = filePath.replace("./assets/", "");
  assetUrlByName.set(name, url as string);
}

// Assets uploaded during this session resolve immediately via object URLs,
// before Vite's file watcher re-runs the glob above on the next reload.
const runtimeAssets = new Map<string, string>();

export function registerRuntimeAsset(filename: string, objectUrl: string): void {
  runtimeAssets.set(filename, objectUrl);
}

/** Resolve an asset filename to a URL the browser can load. */
export function resolveAsset(filename: string): string | undefined {
  if (!filename) return undefined;
  return assetUrlByName.get(filename) ?? runtimeAssets.get(filename);
}

/** Every known asset filename (used by the "insert from project" picker). */
export function listAssets(): string[] {
  const names = new Set<string>([
    ...assetUrlByName.keys(),
    ...runtimeAssets.keys(),
  ]);
  return [...names].sort();
}

export function loadDeck(): { title: string; slides: Slide[] } {
  const ordered: Slide[] = [];
  for (const id of manifest.slides) {
    const slide = slidesById.get(id);
    if (slide) ordered.push(structuredClone(slide));
  }
  // Include any slide files not yet referenced by the manifest, at the end.
  for (const [id, slide] of slidesById) {
    if (!manifest.slides.includes(id)) ordered.push(structuredClone(slide));
  }
  return { title: manifest.title, slides: ordered };
}
