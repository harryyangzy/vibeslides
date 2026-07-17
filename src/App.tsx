import { useEffect } from "react";
import { useEditor } from "./editor/store";
import { Toolbar } from "./components/Toolbar";
import { SlideNavigator } from "./components/SlideNavigator";
import { EditorCanvas } from "./components/EditorCanvas";
import { Inspector } from "./components/Inspector";
import { PresentationMode } from "./components/PresentationMode";

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

export default function App() {
  const presenting = useEditor((s) => s.presenting);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const store = useEditor.getState();
      if (store.presenting) return; // presentation mode owns the keyboard

      const mod = e.metaKey || e.ctrlKey;
      const editable = isEditableTarget(e.target) || store.editingElementId;

      // Save works everywhere.
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void store.saveAll().catch(() => {});
        return;
      }

      if (mod && e.key.toLowerCase() === "z") {
        if (editable) return; // let the field handle its own undo
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        if (editable) return;
        e.preventDefault();
        store.redo();
        return;
      }

      if (editable) return; // stop here while typing

      const selected = store.selectedElement();

      if (mod && e.key.toLowerCase() === "d") {
        if (selected) {
          e.preventDefault();
          store.duplicateElement(selected.id);
        }
        return;
      }

      if ((e.key === "Backspace" || e.key === "Delete") && selected) {
        e.preventDefault();
        store.deleteElement(selected.id);
        return;
      }

      if (e.key === "Escape") {
        store.selectElement(null);
        return;
      }

      if ((e.key === "f" || e.key === "p") && !mod) {
        e.preventDefault();
        store.setPresenting(true);
        return;
      }

      if (e.key.startsWith("Arrow")) {
        // With an element selected, arrows nudge it; otherwise change slides.
        if (selected) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx =
            e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
          const dy =
            e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
          store.beginInteraction();
          store.updateElementLive(selected.id, {
            x: selected.x + dx,
            y: selected.y + dy,
          });
        } else {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") store.nextSlide();
          if (e.key === "ArrowLeft" || e.key === "ArrowUp") store.prevSlide();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-workspace text-ink">
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <SlideNavigator />
        <main className="min-w-0 flex-1">
          <EditorCanvas />
        </main>
        <Inspector />
      </div>
      {presenting && <PresentationMode />}
    </div>
  );
}
