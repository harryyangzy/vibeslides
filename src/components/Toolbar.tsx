import { useState } from "react";
import { useEditor } from "../editor/store";
import { IconButton, TextButton, Divider } from "./ui";
import { IconPlay, IconRedo, IconSave, IconUndo } from "./icons";

export function Toolbar() {
  const title = useEditor((s) => s.title);
  const slides = useEditor((s) => s.slides);
  const currentSlideId = useEditor((s) => s.currentSlideId);
  const dirtyCount = useEditor((s) => s.dirtySlides.size);
  const manifestDirty = useEditor((s) => s.manifestDirty);
  const saving = useEditor((s) => s.saving);
  const lastSavedAt = useEditor((s) => s.lastSavedAt);
  const canUndo = useEditor((s) => s.canUndo());
  const canRedo = useEditor((s) => s.canRedo());
  const undo = useEditor((s) => s.undo);
  const redo = useEditor((s) => s.redo);
  const setPresenting = useEditor((s) => s.setPresenting);
  const saveAll = useEditor((s) => s.saveAll);

  const [error, setError] = useState<string | null>(null);

  const index = slides.findIndex((s) => s.id === currentSlideId);
  const dirty = dirtyCount > 0 || manifestDirty;

  const onSave = async () => {
    setError(null);
    try {
      await saveAll();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const saveLabel = saving
    ? "Saving…"
    : dirty
      ? `Save ${dirtyCount} change${dirtyCount === 1 ? "" : "s"}`
      : lastSavedAt
        ? "Saved"
        : "Save";

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-line bg-surface px-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-ink">
          <span className="text-[13px] font-semibold text-slide">V</span>
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold leading-tight text-ink">
            {title}
          </div>
          <div className="text-[11px] leading-tight text-muted">
            Slide {index + 1} of {slides.length}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {error && (
          <span className="mr-2 max-w-[280px] truncate text-[12px] text-red-700" title={error}>
            {error}
          </span>
        )}
        <IconButton onClick={undo} disabled={!canUndo} title="Undo (Cmd/Ctrl+Z)">
          <IconUndo />
        </IconButton>
        <IconButton
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Cmd/Ctrl+Shift+Z)"
        >
          <IconRedo />
        </IconButton>
        <Divider />
        <TextButton onClick={() => setPresenting(true)} title="Present (F / P)">
          <IconPlay width={16} height={16} />
          Present
        </TextButton>
        <button
          onClick={onSave}
          disabled={saving || !dirty}
          className={[
            "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition",
            dirty
              ? "bg-ink text-slide hover:bg-black/80"
              : "bg-black/5 text-muted",
            "disabled:cursor-not-allowed",
          ].join(" ")}
          title="Save changed slides to files (Cmd/Ctrl+S)"
        >
          <IconSave width={15} height={15} />
          {saveLabel}
          {dirty && !saving && (
            <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-accent" />
          )}
        </button>
      </div>
    </header>
  );
}
