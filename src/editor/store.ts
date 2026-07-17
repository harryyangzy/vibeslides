import { create } from "zustand";
import type {
  ImageElement,
  ImageFit,
  Manifest,
  Slide,
  SlideElement,
  TextAlign,
  TextElement,
} from "../presentation/types";
import type { BackgroundToken, ColorToken, TextStyleName } from "../presentation/theme";
import { layout } from "../presentation/theme";
import { loadDeck } from "../presentation";
import {
  HistoryState,
  pushPast,
  snapshot,
} from "./history";
import { findElement, makeId, nextSlideId } from "./selection";
import {
  deleteSlideFile,
  saveManifest,
  saveSlideFile,
} from "./api";

interface EditorState {
  title: string;
  slides: Slide[];
  currentSlideId: string;
  selectedElementId: string | null;
  editingElementId: string | null;
  presenting: boolean;
  /** Slide ids changed since last save, plus a manifest-dirty flag. */
  dirtySlides: Set<string>;
  manifestDirty: boolean;
  saving: boolean;
  lastSavedAt: number | null;
  history: HistoryState;

  // --- derived helpers ---
  currentSlide: () => Slide | undefined;
  selectedElement: () => SlideElement | undefined;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // --- navigation ---
  selectSlide: (id: string) => void;
  goToIndex: (index: number) => void;
  nextSlide: () => void;
  prevSlide: () => void;

  // --- selection / editing ---
  selectElement: (id: string | null) => void;
  setEditing: (id: string | null) => void;

  // --- history control for interactions ---
  beginInteraction: () => void;
  undo: () => void;
  redo: () => void;

  // --- element mutations ---
  updateElementLive: (elementId: string, patch: Partial<SlideElement>) => void;
  updateElement: (elementId: string, patch: Partial<SlideElement>) => void;
  setTextContent: (elementId: string, content: string) => void;
  setTextStyle: (elementId: string, textStyle: TextStyleName) => void;
  setTextAlign: (elementId: string, align: TextAlign) => void;
  setTextColor: (elementId: string, color: ColorToken) => void;
  setImageFit: (elementId: string, fit: ImageFit) => void;
  setImageSrc: (elementId: string, src: string) => void;
  addTextElement: (textStyle?: TextStyleName) => void;
  addImageElement: (src: string) => void;
  duplicateElement: (elementId: string) => void;
  deleteElement: (elementId: string) => void;

  // --- slide mutations ---
  setSlideBackground: (background: BackgroundToken) => void;
  addSlide: () => void;
  duplicateSlide: (id: string) => void;
  deleteSlide: (id: string) => void;
  reorderSlides: (fromIndex: number, toIndex: number) => void;

  // --- presentation ---
  setPresenting: (presenting: boolean) => void;

  // --- persistence ---
  saveAll: () => Promise<void>;
}

const initialDeck = loadDeck();

function markDirty(state: EditorState, slideId: string): Partial<EditorState> {
  const dirtySlides = new Set(state.dirtySlides);
  dirtySlides.add(slideId);
  return { dirtySlides };
}

/** Replace a single element within the current slide, immutably. */
function patchCurrentElement(
  slides: Slide[],
  currentSlideId: string,
  elementId: string,
  patch: Partial<SlideElement>,
): Slide[] {
  return slides.map((slide) => {
    if (slide.id !== currentSlideId) return slide;
    return {
      ...slide,
      elements: slide.elements.map((el) =>
        el.id === elementId ? ({ ...el, ...patch } as SlideElement) : el,
      ),
    };
  });
}

export const useEditor = create<EditorState>((set, get) => ({
  title: initialDeck.title,
  slides: initialDeck.slides,
  currentSlideId: initialDeck.slides[0]?.id ?? "",
  selectedElementId: null,
  editingElementId: null,
  presenting: false,
  dirtySlides: new Set<string>(),
  manifestDirty: false,
  saving: false,
  lastSavedAt: null,
  history: { past: [], future: [] },

  currentSlide: () => get().slides.find((s) => s.id === get().currentSlideId),
  selectedElement: () =>
    findElement(get().currentSlide(), get().selectedElementId),
  canUndo: () => get().history.past.length > 0,
  canRedo: () => get().history.future.length > 0,

  selectSlide: (id) =>
    set({ currentSlideId: id, selectedElementId: null, editingElementId: null }),

  goToIndex: (index) => {
    const { slides } = get();
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    const target = slides[clamped];
    if (target) get().selectSlide(target.id);
  },

  nextSlide: () => {
    const { slides, currentSlideId } = get();
    const i = slides.findIndex((s) => s.id === currentSlideId);
    get().goToIndex(i + 1);
  },

  prevSlide: () => {
    const { slides, currentSlideId } = get();
    const i = slides.findIndex((s) => s.id === currentSlideId);
    get().goToIndex(i - 1);
  },

  selectElement: (id) => set({ selectedElementId: id, editingElementId: null }),
  setEditing: (id) => set({ editingElementId: id, selectedElementId: id }),

  beginInteraction: () =>
    set((state) => ({
      history: pushPast(
        state.history,
        snapshot(state.slides, state.currentSlideId),
      ),
    })),

  undo: () =>
    set((state) => {
      const prev = state.history.past[state.history.past.length - 1];
      if (!prev) return {};
      const future = [
        snapshot(state.slides, state.currentSlideId),
        ...state.history.future,
      ];
      const dirty = new Set(state.dirtySlides);
      prev.slides.forEach((s) => dirty.add(s.id));
      state.slides.forEach((s) => dirty.add(s.id));
      return {
        slides: structuredClone(prev.slides),
        currentSlideId: prev.currentSlideId,
        selectedElementId: null,
        editingElementId: null,
        dirtySlides: dirty,
        manifestDirty: true,
        history: { past: state.history.past.slice(0, -1), future },
      };
    }),

  redo: () =>
    set((state) => {
      const next = state.history.future[0];
      if (!next) return {};
      const past = [
        ...state.history.past,
        snapshot(state.slides, state.currentSlideId),
      ];
      const dirty = new Set(state.dirtySlides);
      next.slides.forEach((s) => dirty.add(s.id));
      state.slides.forEach((s) => dirty.add(s.id));
      return {
        slides: structuredClone(next.slides),
        currentSlideId: next.currentSlideId,
        selectedElementId: null,
        editingElementId: null,
        dirtySlides: dirty,
        manifestDirty: true,
        history: { past, future: state.history.future.slice(1) },
      };
    }),

  // Live update during a drag/resize; assumes beginInteraction() already ran.
  updateElementLive: (elementId, patch) =>
    set((state) => ({
      slides: patchCurrentElement(
        state.slides,
        state.currentSlideId,
        elementId,
        patch,
      ),
      ...markDirty(state, state.currentSlideId),
    })),

  // Discrete update that records one history entry.
  updateElement: (elementId, patch) => {
    get().beginInteraction();
    get().updateElementLive(elementId, patch);
  },

  setTextContent: (elementId, content) =>
    get().updateElementLive(elementId, { content } as Partial<TextElement>),

  setTextStyle: (elementId, textStyle) =>
    get().updateElement(elementId, { textStyle } as Partial<TextElement>),

  setTextAlign: (elementId, align) =>
    get().updateElement(elementId, { align } as Partial<TextElement>),

  setTextColor: (elementId, color) =>
    get().updateElement(elementId, { color } as Partial<TextElement>),

  setImageFit: (elementId, fit) =>
    get().updateElement(elementId, { fit } as Partial<ImageElement>),

  setImageSrc: (elementId, src) =>
    get().updateElement(elementId, { src } as Partial<ImageElement>),

  addTextElement: (textStyle = "heading") => {
    const slide = get().currentSlide();
    if (!slide) return;
    get().beginInteraction();
    const el: TextElement = {
      id: makeId("text"),
      type: "text",
      textStyle,
      content: "New text",
      align: "left",
      x: layout.margin,
      y: layout.margin,
      width: 640,
      height: 120,
    };
    set((state) => ({
      slides: state.slides.map((s) =>
        s.id === slide.id ? { ...s, elements: [...s.elements, el] } : s,
      ),
      selectedElementId: el.id,
      ...markDirty(state, slide.id),
    }));
  },

  addImageElement: (src) => {
    const slide = get().currentSlide();
    if (!slide) return;
    get().beginInteraction();
    const el: ImageElement = {
      id: makeId("image"),
      type: "image",
      src,
      fit: "cover",
      radius: "medium",
      x: layout.slideWidth / 2 - 300,
      y: layout.slideHeight / 2 - 200,
      width: 600,
      height: 400,
    };
    set((state) => ({
      slides: state.slides.map((s) =>
        s.id === slide.id ? { ...s, elements: [...s.elements, el] } : s,
      ),
      selectedElementId: el.id,
      ...markDirty(state, slide.id),
    }));
  },

  duplicateElement: (elementId) => {
    const slide = get().currentSlide();
    const el = findElement(slide, elementId);
    if (!slide || !el) return;
    get().beginInteraction();
    const copy = {
      ...structuredClone(el),
      id: makeId(el.type),
      x: el.x + 24,
      y: el.y + 24,
    } as SlideElement;
    set((state) => ({
      slides: state.slides.map((s) =>
        s.id === slide.id ? { ...s, elements: [...s.elements, copy] } : s,
      ),
      selectedElementId: copy.id,
      ...markDirty(state, slide.id),
    }));
  },

  deleteElement: (elementId) => {
    const slide = get().currentSlide();
    if (!slide) return;
    get().beginInteraction();
    set((state) => ({
      slides: state.slides.map((s) =>
        s.id === slide.id
          ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
          : s,
      ),
      selectedElementId: null,
      editingElementId: null,
      ...markDirty(state, slide.id),
    }));
  },

  setSlideBackground: (background) => {
    const slide = get().currentSlide();
    if (!slide) return;
    get().beginInteraction();
    set((state) => ({
      slides: state.slides.map((s) =>
        s.id === slide.id ? { ...s, background } : s,
      ),
      ...markDirty(state, slide.id),
    }));
  },

  addSlide: () => {
    get().beginInteraction();
    const ids = get().slides.map((s) => s.id);
    const id = nextSlideId(ids, "untitled");
    const newSlide: Slide = {
      id,
      title: "Untitled slide",
      background: "slide",
      elements: [
        {
          id: makeId("text"),
          type: "text",
          textStyle: "heading",
          content: "New slide",
          align: "left",
          x: layout.margin,
          y: layout.margin,
          width: 900,
          height: 120,
        },
      ],
    };
    set((state) => {
      const index = state.slides.findIndex((s) => s.id === state.currentSlideId);
      const slides = [...state.slides];
      slides.splice(index + 1, 0, newSlide);
      const dirty = new Set(state.dirtySlides);
      dirty.add(id);
      return {
        slides,
        currentSlideId: id,
        selectedElementId: null,
        dirtySlides: dirty,
        manifestDirty: true,
      };
    });
  },

  duplicateSlide: (id) => {
    get().beginInteraction();
    const source = get().slides.find((s) => s.id === id);
    if (!source) return;
    const ids = get().slides.map((s) => s.id);
    const newId = nextSlideId(ids, "copy");
    const copy: Slide = {
      ...structuredClone(source),
      id: newId,
      title: `${source.title} (copy)`,
      elements: source.elements.map((el) => ({
        ...structuredClone(el),
        id: makeId(el.type),
      })),
    };
    set((state) => {
      const index = state.slides.findIndex((s) => s.id === id);
      const slides = [...state.slides];
      slides.splice(index + 1, 0, copy);
      const dirty = new Set(state.dirtySlides);
      dirty.add(newId);
      return {
        slides,
        currentSlideId: newId,
        selectedElementId: null,
        dirtySlides: dirty,
        manifestDirty: true,
      };
    });
  },

  deleteSlide: (id) => {
    if (get().slides.length <= 1) return; // never delete the last slide
    get().beginInteraction();
    set((state) => {
      const index = state.slides.findIndex((s) => s.id === id);
      const slides = state.slides.filter((s) => s.id !== id);
      const nextCurrent =
        state.currentSlideId === id
          ? slides[Math.max(0, index - 1)]?.id ?? slides[0].id
          : state.currentSlideId;
      return {
        slides,
        currentSlideId: nextCurrent,
        selectedElementId: null,
        manifestDirty: true,
      };
    });
    // Remove the file on disk too.
    void deleteSlideFile(id);
  },

  reorderSlides: (fromIndex, toIndex) => {
    if (fromIndex === toIndex) return;
    get().beginInteraction();
    set((state) => {
      const slides = [...state.slides];
      const [moved] = slides.splice(fromIndex, 1);
      slides.splice(toIndex, 0, moved);
      return { slides, manifestDirty: true };
    });
  },

  setPresenting: (presenting) =>
    set({ presenting, selectedElementId: null, editingElementId: null }),

  saveAll: async () => {
    const state = get();
    if (state.saving) return;
    set({ saving: true });
    try {
      const dirtyIds = [...state.dirtySlides];
      for (const id of dirtyIds) {
        const slide = state.slides.find((s) => s.id === id);
        if (slide) await saveSlideFile(slide);
      }
      if (state.manifestDirty || dirtyIds.length > 0) {
        const manifest: Manifest = {
          title: state.title,
          slides: state.slides.map((s) => s.id),
        };
        await saveManifest(manifest);
      }
      set({
        dirtySlides: new Set<string>(),
        manifestDirty: false,
        saving: false,
        lastSavedAt: Date.now(),
      });
    } catch (err) {
      set({ saving: false });
      throw err;
    }
  },
}));
