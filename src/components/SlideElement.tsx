import { Rnd } from "react-rnd";
import type { SlideElement } from "../presentation/types";
import type { ColorToken } from "../presentation/theme";
import { colors } from "../presentation/theme";
import { useEditor } from "../editor/store";
import { TextElementView } from "./TextElement";
import { ImageElementView } from "./ImageElement";

interface Props {
  element: SlideElement;
  /** Stage scale, so react-rnd can translate screen pixels into slide units. */
  scale: number;
  defaultColor: ColorToken;
}

const HANDLE_CLASSES = {
  topLeft: "rnd-handle",
  topRight: "rnd-handle",
  bottomLeft: "rnd-handle",
  bottomRight: "rnd-handle",
  top: "rnd-handle",
  bottom: "rnd-handle",
  left: "rnd-handle",
  right: "rnd-handle",
};

/**
 * An interactive element on the editor canvas: a react-rnd wrapper that handles
 * selection, dragging, and resizing, with the visual content rendered inside.
 * Images lock their aspect ratio by default; text can be resized freely to
 * reshape its bounding box.
 */
export function EditableElement({ element, scale, defaultColor }: Props) {
  const selectedElementId = useEditor((s) => s.selectedElementId);
  const editingElementId = useEditor((s) => s.editingElementId);
  const selectElement = useEditor((s) => s.selectElement);
  const setEditing = useEditor((s) => s.setEditing);
  const beginInteraction = useEditor((s) => s.beginInteraction);
  const updateElementLive = useEditor((s) => s.updateElementLive);

  const selected = selectedElementId === element.id;
  const editing = editingElementId === element.id;
  const isImage = element.type === "image";

  return (
    <Rnd
      scale={scale}
      size={{ width: element.width, height: element.height }}
      position={{ x: element.x, y: element.y }}
      bounds="parent"
      disableDragging={editing}
      lockAspectRatio={isImage}
      enableResizing={
        selected && !editing
          ? {
              topLeft: true,
              topRight: true,
              bottomLeft: true,
              bottomRight: true,
              top: !isImage,
              bottom: !isImage,
              left: !isImage,
              right: !isImage,
            }
          : false
      }
      resizeHandleClasses={selected && !editing ? HANDLE_CLASSES : {}}
      onMouseDown={(e) => {
        e.stopPropagation();
        if (!selected) selectElement(element.id);
      }}
      onDragStart={() => {
        selectElement(element.id);
        beginInteraction();
      }}
      onDrag={(_e, d) => updateElementLive(element.id, { x: d.x, y: d.y })}
      onDragStop={(_e, d) =>
        updateElementLive(element.id, {
          x: Math.round(d.x),
          y: Math.round(d.y),
        })
      }
      onResizeStart={() => {
        selectElement(element.id);
        beginInteraction();
      }}
      onResize={(_e, _dir, refEl, _delta, pos) =>
        updateElementLive(element.id, {
          width: parseFloat(refEl.style.width),
          height: parseFloat(refEl.style.height),
          x: pos.x,
          y: pos.y,
        })
      }
      onResizeStop={(_e, _dir, refEl, _delta, pos) =>
        updateElementLive(element.id, {
          width: Math.round(parseFloat(refEl.style.width)),
          height: Math.round(parseFloat(refEl.style.height)),
          x: Math.round(pos.x),
          y: Math.round(pos.y),
        })
      }
      onDoubleClick={() => {
        if (element.type === "text") setEditing(element.id);
      }}
      style={{ zIndex: selected ? 20 : 1 }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          boxSizing: "border-box",
          outline: selected
            ? `${1.5 / scale}px solid ${colors.text}`
            : "none",
          cursor: editing ? "text" : "move",
        }}
      >
        {element.type === "text" ? (
          <TextElementView
            element={element}
            editing={editing}
            defaultColor={defaultColor}
          />
        ) : (
          <ImageElementView element={element} />
        )}
      </div>
    </Rnd>
  );
}
