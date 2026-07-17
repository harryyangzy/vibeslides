import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Slide } from "../presentation/types";
import { useEditor } from "../editor/store";
import { SlideView } from "./SlideView";
import { IconButton } from "./ui";
import { IconDuplicate, IconPlus, IconTrash, IconDrag } from "./icons";

const THUMB_WIDTH = 176;

function Thumbnail({ slide, index }: { slide: Slide; index: number }) {
  const currentSlideId = useEditor((s) => s.currentSlideId);
  const selectSlide = useEditor((s) => s.selectSlide);
  const duplicateSlide = useEditor((s) => s.duplicateSlide);
  const deleteSlide = useEditor((s) => s.deleteSlide);
  const total = useEditor((s) => s.slides.length);

  const active = slide.id === currentSlideId;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: slide.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
      className="group relative"
    >
      <div className="flex items-start gap-2">
        <span className="mt-1 w-4 shrink-0 text-right text-[11px] font-medium text-muted">
          {index + 1}
        </span>
        <button
          onClick={() => selectSlide(slide.id)}
          className={[
            "relative block overflow-hidden rounded-md border transition",
            active
              ? "border-ink ring-1 ring-ink"
              : "border-line hover:border-muted",
          ].join(" ")}
          style={{ width: THUMB_WIDTH, lineHeight: 0 }}
        >
          <SlideView slide={slide} width={THUMB_WIDTH} />
        </button>
      </div>

      <div className="absolute right-1 top-1 flex gap-0.5 opacity-0 transition group-hover:opacity-100">
        <button
          {...attributes}
          {...listeners}
          title="Drag to reorder"
          className="flex h-6 w-6 cursor-grab items-center justify-center rounded bg-slide/90 text-ink shadow-sm active:cursor-grabbing"
        >
          <IconDrag width={14} height={14} />
        </button>
        <button
          onClick={() => duplicateSlide(slide.id)}
          title="Duplicate slide"
          className="flex h-6 w-6 items-center justify-center rounded bg-slide/90 text-ink shadow-sm hover:bg-slide"
        >
          <IconDuplicate width={14} height={14} />
        </button>
        <button
          onClick={() => deleteSlide(slide.id)}
          disabled={total <= 1}
          title="Delete slide"
          className="flex h-6 w-6 items-center justify-center rounded bg-slide/90 text-ink shadow-sm hover:bg-slide disabled:opacity-30"
        >
          <IconTrash width={14} height={14} />
        </button>
      </div>
    </div>
  );
}

export function SlideNavigator() {
  const slides = useEditor((s) => s.slides);
  const addSlide = useEditor((s) => s.addSlide);
  const reorderSlides = useEditor((s) => s.reorderSlides);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = slides.findIndex((s) => s.id === active.id);
    const to = slides.findIndex((s) => s.id === over.id);
    if (from !== -1 && to !== -1) reorderSlides(from, to);
  };

  return (
    <aside className="flex h-full w-[220px] shrink-0 flex-col border-r border-line bg-surface">
      <div className="flex items-center justify-between px-3 py-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          Slides
        </span>
        <IconButton onClick={addSlide} title="Add slide">
          <IconPlus />
        </IconButton>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={slides.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-2.5">
              {slides.map((slide, i) => (
                <Thumbnail key={slide.id} slide={slide} index={i} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </aside>
  );
}
