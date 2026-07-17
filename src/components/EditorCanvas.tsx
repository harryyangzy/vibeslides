import { useLayoutEffect, useRef, useState } from "react";
import { backgrounds, layout } from "../presentation/theme";
import { useEditor } from "../editor/store";
import { EditableElement } from "./SlideElement";

const PADDING = 48;

/** Track a container's pixel size with a ResizeObserver. */
function useContainerSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      setSize({ width: rect.width, height: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function EditorCanvas() {
  const [ref, size] = useContainerSize<HTMLDivElement>();
  const slide = useEditor((s) => s.currentSlide());
  const selectElement = useEditor((s) => s.selectElement);

  const available = {
    width: Math.max(0, size.width - PADDING * 2),
    height: Math.max(0, size.height - PADDING * 2),
  };
  const scale = Math.min(
    available.width / layout.slideWidth,
    available.height / layout.slideHeight,
  );
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 0.5;
  const displayWidth = layout.slideWidth * safeScale;
  const displayHeight = layout.slideHeight * safeScale;

  const bg = slide ? backgrounds[slide.background] ?? backgrounds.slide : backgrounds.slide;

  return (
    <div
      ref={ref}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-workspace"
      onMouseDown={() => selectElement(null)}
    >
      {slide && (
        <div
          className="slide-shadow no-select"
          style={{
            width: displayWidth,
            height: displayHeight,
            background: bg.fill,
            position: "relative",
          }}
          onMouseDown={(e) => {
            // Clicks on the sheet (not an element) clear the selection.
            if (e.target === e.currentTarget) selectElement(null);
          }}
        >
          <div
            style={{
              width: layout.slideWidth,
              height: layout.slideHeight,
              transform: `scale(${safeScale})`,
              transformOrigin: "top left",
              position: "absolute",
              top: 0,
              left: 0,
            }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) selectElement(null);
            }}
          >
            {slide.elements.map((el) => (
              <EditableElement
                key={el.id}
                element={el}
                scale={safeScale}
                defaultColor={bg.text}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
