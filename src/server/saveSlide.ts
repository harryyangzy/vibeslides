import { promises as fs } from "node:fs";
import path from "node:path";
import type { Connect, Plugin, ViteDevServer } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * A Vite dev-server plugin that exposes a tiny local API for writing
 * presentation data back into the repository. This is what makes the deck
 * Git-backed: the editor sends slide JSON here, and this writes real files
 * that `git status` can see. It never commits or pushes — that stays manual
 * and visible, which is the whole point of the workshop.
 */

const PRESENTATION_DIR = path.resolve(process.cwd(), "src", "presentation");
const SLIDES_DIR = path.join(PRESENTATION_DIR, "slides");
const ASSETS_DIR = path.join(PRESENTATION_DIR, "assets");
const MANIFEST_PATH = path.join(PRESENTATION_DIR, "manifest.json");

// Slide ids and asset names go into file paths, so keep them boring and safe.
const SAFE_ID = /^[a-z0-9][a-z0-9-]*$/i;

function sanitizeId(id: string): string | null {
  return SAFE_ID.test(id) ? id : null;
}

function sanitizeFilename(name: string): string | null {
  const base = path.basename(name);
  if (base !== name) return null;
  if (!/^[a-z0-9][a-z0-9._-]*\.(png|jpe?g|gif|webp|svg)$/i.test(base)) {
    return null;
  }
  return base;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      // ~25MB guard so an accidental huge upload doesn't blow up the dev server.
      if (size > 25 * 1024 * 1024) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  const payload = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(payload);
}

async function writeSlide(id: string, slide: unknown): Promise<string> {
  await fs.mkdir(SLIDES_DIR, { recursive: true });
  const filePath = path.join(SLIDES_DIR, `${id}.json`);
  await fs.writeFile(filePath, JSON.stringify(slide, null, 2) + "\n", "utf8");
  return filePath;
}

async function deleteSlide(id: string): Promise<void> {
  const filePath = path.join(SLIDES_DIR, `${id}.json`);
  await fs.rm(filePath, { force: true });
}

async function writeManifest(manifest: unknown): Promise<void> {
  await fs.mkdir(PRESENTATION_DIR, { recursive: true });
  await fs.writeFile(
    MANIFEST_PATH,
    JSON.stringify(manifest, null, 2) + "\n",
    "utf8",
  );
}

async function writeAsset(filename: string, dataUrl: string): Promise<string> {
  await fs.mkdir(ASSETS_DIR, { recursive: true });
  const match = /^data:[^;]+;base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error("Expected a base64 data URL");
  const buffer = Buffer.from(match[1], "base64");
  const filePath = path.join(ASSETS_DIR, filename);
  await fs.writeFile(filePath, buffer);
  return filePath;
}

async function handle(
  req: Connect.IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const url = req.url ?? "";
  if (!url.startsWith("/api/")) return false;

  const method = (req.method ?? "GET").toUpperCase();
  const pathname = url.split("?")[0];

  try {
    // POST /api/slides/:id  → write a single slide file
    const slideMatch = /^\/api\/slides\/([^/]+)$/.exec(pathname);
    if (slideMatch && method === "POST") {
      const id = sanitizeId(decodeURIComponent(slideMatch[1]));
      if (!id) {
        sendJson(res, 400, { error: "Invalid slide id" });
        return true;
      }
      const body = JSON.parse(await readBody(req));
      const filePath = await writeSlide(id, body);
      sendJson(res, 200, { ok: true, file: path.relative(process.cwd(), filePath) });
      return true;
    }

    // DELETE /api/slides/:id  → remove a slide file
    if (slideMatch && method === "DELETE") {
      const id = sanitizeId(decodeURIComponent(slideMatch[1]));
      if (!id) {
        sendJson(res, 400, { error: "Invalid slide id" });
        return true;
      }
      await deleteSlide(id);
      sendJson(res, 200, { ok: true });
      return true;
    }

    // POST /api/manifest  → write slide order + deck title
    if (pathname === "/api/manifest" && method === "POST") {
      const body = JSON.parse(await readBody(req));
      await writeManifest(body);
      sendJson(res, 200, { ok: true });
      return true;
    }

    // POST /api/upload  → { filename, dataUrl } → write to assets/
    if (pathname === "/api/upload" && method === "POST") {
      const body = JSON.parse(await readBody(req));
      const filename = sanitizeFilename(String(body.filename ?? ""));
      if (!filename) {
        sendJson(res, 400, { error: "Invalid filename" });
        return true;
      }
      await writeAsset(filename, String(body.dataUrl ?? ""));
      sendJson(res, 200, { ok: true, filename });
      return true;
    }

    sendJson(res, 404, { error: "Unknown endpoint" });
    return true;
  } catch (err) {
    sendJson(res, 500, { error: (err as Error).message });
    return true;
  }
}

export function deckApiPlugin(): Plugin {
  return {
    name: "vibe-deck-api",
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        void handle(req, res).then((handled) => {
          if (!handled) next();
        });
      });
    },
  };
}
