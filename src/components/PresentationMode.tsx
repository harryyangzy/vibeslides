import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { layout } from "../presentation/theme";
import { useEditor } from "../editor/store";
import { SlideView } from "./SlideView";
import { IconChevronLeft, IconChevronRight, IconClose } from "./icons";

export function PresentationMode() {
  const slide = useEditor((s) => s.currentSlide());
  const slides = useEditor((s) => s.slides);
  const currentSlideId = useEditor((s) => s.currentSlideId);
  const nextSlide = useEditor((s) => s.nextSlide);
  const prevSlide = useEditor((s) => s.prevSlide);
  const setPresenting = useEditor((s) => s.setPresenting);

  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [showChrome, setShowChrome] = useState(true);
  const hideTimer = useRef<number>();

  useLayoutEffect(() => {
    const onResize = () =>
      setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const exit = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    setPresenting(false);
  };

  useEffect(() => {
    // Try to go truly fullscreen; harmless if the browser refuses.
    void document.documentElement.requestFullscreen?.().catch(() => {});

    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
        case " ":
        case "PageDown":
          e.preventDefault();
          nextSlide();
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          e.preventDefault();
          prevSlide();
          break;
        case "Escape":
          exit();
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);

    const onFsChange = () => {
      if (!document.fullscreenElement) setPresenting(false);
    };
    document.addEventListener("fullscreenchange", onFsChange);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const revealChrome = () => {
    setShowChrome(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowChrome(false), 2200);
  };

  // Fit the 16:9 slide within the viewport.
  const width = Math.min(size.width, size.height * (layout.slideWidth / layout.slideHeight));
  const index = slides.findIndex((s) => s.id === currentSlideId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0e0d]"
      onMouseMove={revealChrome}
    >
      {slide && <SlideView slide={slide} width={width} />}

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-6 py-5 transition-opacity"
        style={{ opacity: showChrome ? 1 : 0 }}
      >
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-black/40 px-1.5 py-1 backdrop-blur">
          <button
            onClick={prevSlide}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slide/90 hover:bg-white/10"
            title="Previous"
          >
            <IconChevronLeft />
          </button>
          <span className="px-2 text-[13px] tabular-nums text-slide/80">
            {index + 1} / {slides.length}
          </span>
          <button
            onClick={nextSlide}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slide/90 hover:bg-white/10"
            title="Next"
          >
            <IconChevronRight />
          </button>
        </div>
        <button
          onClick={exit}
          className="pointer-events-auto flex h-9 items-center gap-1.5 rounded-full bg-black/40 px-3 text-[13px] text-slide/90 backdrop-blur hover:bg-white/10"
          title="Exit (Esc)"
        >
          <IconClose width={16} height={16} /> Exit
        </button>
      </div>
    </div>
  );
}
