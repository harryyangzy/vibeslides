import type { ImageElement } from "../presentation/types";
import { layout } from "../presentation/theme";
import { resolveAsset } from "../presentation";

const RADIUS: Record<NonNullable<ImageElement["radius"]>, number> = {
  none: 0,
  small: layout.radiusSmall,
  medium: layout.radiusMedium,
  large: layout.radiusLarge,
};

export function ImageElementView({ element }: { element: ImageElement }) {
  const url = resolveAsset(element.src);
  const radius = RADIUS[element.radius ?? "none"];

  if (!url) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: radius,
          border: "1px dashed #cecec7",
          background: "#e9e9e4",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#74746e",
          fontFamily: "'Geist Mono', monospace",
          fontSize: 14,
          textAlign: "center",
          padding: 12,
          boxSizing: "border-box",
        }}
      >
        missing: {element.src || "no image"}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={element.alt ?? ""}
      draggable={false}
      style={{
        width: "100%",
        height: "100%",
        objectFit: element.fit,
        borderRadius: radius,
        display: "block",
        pointerEvents: "none",
        userSelect: "none",
      }}
    />
  );
}
