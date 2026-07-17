import { useRef, useState } from "react";
import type { ImageElement, TextElement } from "../presentation/types";
import {
  type BackgroundToken,
  type ColorToken,
  type TextStyleName,
  colors,
  textStyleOrder,
  textStyles,
} from "../presentation/theme";
import { listAssets, registerRuntimeAsset, resolveAsset } from "../presentation";
import { uploadImage } from "../editor/api";
import { useEditor } from "../editor/store";
import { IconButton, SectionLabel, TextButton } from "./ui";
import { IconDuplicate, IconImage, IconText, IconTrash } from "./icons";

const BG_TOKENS: BackgroundToken[] = ["slide", "surface", "text", "accent"];
const COLOR_TOKENS: ColorToken[] = ["text", "muted", "accent", "slide"];
const ALIGN: TextElement["align"][] = ["left", "center", "right"];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <SectionLabel>{label}</SectionLabel>
      {children}
    </div>
  );
}

function slugify(name: string): string {
  const dot = name.lastIndexOf(".");
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "png";
  const base = (dot >= 0 ? name.slice(0, dot) : name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base || "image"}-${Date.now().toString(36)}.${ext}`;
}

/** Shared image-picker used both for inserting and replacing images. */
function ImagePicker({ onPick }: { onPick: (src: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const assets = listAssets();

  const onUpload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const filename = slugify(file.name);
      const stored = await uploadImage(filename, dataUrl);
      // Show it immediately without waiting for a reload.
      registerRuntimeAsset(stored, URL.createObjectURL(file));
      onPick(stored);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-2 grid grid-cols-3 gap-1.5">
        {assets.map((name) => (
          <button
            key={name}
            onClick={() => onPick(name)}
            title={name}
            className="aspect-square overflow-hidden rounded border border-line bg-surface hover:border-ink"
          >
            <img
              src={resolveAsset(name)}
              alt={name}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
        {assets.length === 0 && (
          <p className="col-span-3 text-[12px] text-muted">
            No images in the project yet.
          </p>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void onUpload(file);
          e.target.value = "";
        }}
      />
      <TextButton
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="w-full justify-center border border-line"
      >
        {busy ? "Uploading…" : "Upload image to project"}
      </TextButton>
      {error && <p className="mt-1.5 text-[12px] text-red-700">{error}</p>}
    </div>
  );
}

function TextInspector({ element }: { element: TextElement }) {
  const setTextStyle = useEditor((s) => s.setTextStyle);
  const setTextAlign = useEditor((s) => s.setTextAlign);
  const setTextColor = useEditor((s) => s.setTextColor);

  return (
    <>
      <Field label="Text style">
        <select
          value={element.textStyle}
          onChange={(e) => setTextStyle(element.id, e.target.value as TextStyleName)}
          className="w-full rounded-md border border-line bg-slide px-2.5 py-2 text-[13px] text-ink outline-none focus:border-ink"
        >
          {textStyleOrder.map((name) => (
            <option key={name} value={name}>
              {name[0].toUpperCase() + name.slice(1)} · {textStyles[name].fontSize}px
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[11px] text-muted">
          Formatting is limited to design-system styles on purpose.
        </p>
      </Field>

      <Field label="Alignment">
        <div className="flex gap-1">
          {ALIGN.map((a) => (
            <button
              key={a}
              onClick={() => setTextAlign(element.id, a!)}
              className={[
                "flex-1 rounded-md border px-2 py-1.5 text-[12px] capitalize transition",
                (element.align ?? "left") === a
                  ? "border-ink bg-ink text-slide"
                  : "border-line bg-slide text-ink hover:border-muted",
              ].join(" ")}
            >
              {a}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Colour">
        <div className="flex gap-1.5">
          {COLOR_TOKENS.map((token) => (
            <button
              key={token}
              onClick={() => setTextColor(element.id, token)}
              title={token}
              className={[
                "h-8 w-8 rounded-md border transition",
                element.color === token
                  ? "border-ink ring-1 ring-ink"
                  : "border-line hover:border-muted",
              ].join(" ")}
              style={{ background: colors[token] }}
            />
          ))}
        </div>
      </Field>
    </>
  );
}

function ImageInspector({ element }: { element: ImageElement }) {
  const setImageFit = useEditor((s) => s.setImageFit);
  const setImageSrc = useEditor((s) => s.setImageSrc);

  return (
    <>
      <Field label="Fit">
        <div className="flex gap-1">
          {(["cover", "contain"] as const).map((fit) => (
            <button
              key={fit}
              onClick={() => setImageFit(element.id, fit)}
              className={[
                "flex-1 rounded-md border px-2 py-1.5 text-[12px] capitalize transition",
                element.fit === fit
                  ? "border-ink bg-ink text-slide"
                  : "border-line bg-slide text-ink hover:border-muted",
              ].join(" ")}
            >
              {fit}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Replace image">
        <ImagePicker onPick={(src) => setImageSrc(element.id, src)} />
      </Field>
    </>
  );
}

function EmptyInspector() {
  const slide = useEditor((s) => s.currentSlide());
  const setSlideBackground = useEditor((s) => s.setSlideBackground);
  const addTextElement = useEditor((s) => s.addTextElement);
  const addImageElement = useEditor((s) => s.addImageElement);

  if (!slide) return null;

  return (
    <>
      <Field label="Add to slide">
        <div className="flex gap-1.5">
          <TextButton
            onClick={() => addTextElement("heading")}
            className="flex-1 justify-center border border-line"
          >
            <IconText width={16} height={16} /> Text
          </TextButton>
        </div>
      </Field>

      <Field label="Insert image">
        <ImagePicker onPick={(src) => addImageElement(src)} />
      </Field>

      <Field label="Slide background">
        <div className="flex gap-1.5">
          {BG_TOKENS.map((token) => (
            <button
              key={token}
              onClick={() => setSlideBackground(token)}
              title={token}
              className={[
                "h-9 flex-1 rounded-md border text-[11px] transition",
                slide.background === token
                  ? "border-ink ring-1 ring-ink"
                  : "border-line hover:border-muted",
              ].join(" ")}
              style={{
                background: colors[token === "text" ? "text" : token],
                color: token === "text" || token === "accent" ? colors.slide : colors.text,
              }}
            >
              {token}
            </button>
          ))}
        </div>
      </Field>
    </>
  );
}

export function Inspector() {
  const selected = useEditor((s) => s.selectedElement());
  const duplicateElement = useEditor((s) => s.duplicateElement);
  const deleteElement = useEditor((s) => s.deleteElement);

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-l border-line bg-surface">
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          {selected ? (selected.type === "text" ? "Text" : "Image") : "Slide"}
        </span>
        {selected && (
          <div className="flex gap-0.5">
            <IconButton
              onClick={() => duplicateElement(selected.id)}
              title="Duplicate (Cmd/Ctrl+D)"
            >
              <IconDuplicate />
            </IconButton>
            <IconButton
              onClick={() => deleteElement(selected.id)}
              title="Delete (Backspace)"
            >
              <IconTrash />
            </IconButton>
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto px-3.5 pb-6 pt-1">
        {!selected && <EmptyInspector />}
        {selected?.type === "text" && <TextInspector element={selected} />}
        {selected?.type === "image" && <ImageInspector element={selected} />}
      </div>
      {!selected && (
        <div className="border-t border-line px-3.5 py-2.5 text-[11px] leading-relaxed text-muted">
          <IconImage width={13} height={13} className="mb-0.5 inline" /> Double-click
          text to edit. Drag to move. Select an image to resize.
        </div>
      )}
    </aside>
  );
}
