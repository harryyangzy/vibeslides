import type { Slide } from "../presentation/types";
import { backgrounds, colors, layout } from "../presentation/theme";
import { TextElementView } from "./TextElement";
import { ImageElementView } from "./ImageElement";

interface Props {
  slide: Slide;
  /** Rendered pixel width; height is derived from the fixed 16:9 ratio. */
  width: number;
}

/**
 * Static, non-interactive render of a slide. Used for thumbnails and
 * presentation mode. Draws in the logical 1600 x 900 space and scales the
 * whole thing with a CSS transform so coordinates stay resolution-independent.
 */
export function SlideView({ slide, width }: Props) {
  const scale = width / layout.slideWidth;
  const height = width / (layout.slideWidth / layout.slideHeight);
  const bg = backgrounds[slide.background] ?? backgrounds.slide;

  return (
    <div
      style={{
        width,
        height,
        overflow: "hidden",
        position: "relative",
        background: bg.fill,
        borderRadius: 2,
      }}
    >
      <div
        style={{
          width: layout.slideWidth,
          height: layout.slideHeight,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          position: "absolute",
          top: 0,
          left: 0,
        }}
      >
        {slide.elements.map((el) => (
          <div
            key={el.id}
            style={{
              position: "absolute",
              left: el.x,
              top: el.y,
              width: el.width,
              height: el.height,
            }}
          >
            {el.type === "text" ? (
              <TextElementView element={el} defaultColor={bg.text} />
            ) : (
              <ImageElementView element={el} />
            )}
          </div>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          boxShadow: `inset 0 0 0 1px ${colors.border}`,
          borderRadius: 2,
        }}
      />
    </div>
  );
}
