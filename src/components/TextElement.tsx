import { useEffect, useRef } from "react";
import type { TextElement } from "../presentation/types";
import { colors, textStyleToCss } from "../presentation/theme";
import type { ColorToken } from "../presentation/theme";
import { useEditor } from "../editor/store";

interface Props {
  element: TextElement;
  editing?: boolean;
  /** Colour to fall back to when the element has no explicit colour token. */
  defaultColor: ColorToken;
}

/**
 * Renders a text element. When `editing` is true it becomes an uncontrolled
 * contentEditable: the DOM owns the text while typing (so the caret never
 * jumps), and we commit the result back into the store on blur.
 */
export function TextElementView({ element, editing, defaultColor }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const updateElement = useEditor((s) => s.updateElement);
  const setEditing = useEditor((s) => s.setEditing);

  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      const range = document.createRange();
      range.selectNodeContents(ref.current);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [editing]);

  const css = textStyleToCss(element.textStyle);
  const color = colors[element.color ?? defaultColor];

  const commit = () => {
    const next = ref.current?.innerText ?? element.content;
    if (next !== element.content) {
      updateElement(element.id, { content: next });
    }
    setEditing(null);
  };

  return (
    <div
      ref={ref}
      contentEditable={editing}
      suppressContentEditableWarning
      onBlur={editing ? commit : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          ref.current?.blur();
        }
        // Let Enter create newlines; Cmd/Ctrl+Enter also commits.
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          ref.current?.blur();
        }
        e.stopPropagation();
      }}
      style={{
        ...css,
        color,
        textAlign: element.align ?? "left",
        width: "100%",
        height: "100%",
        margin: 0,
        outline: "none",
        overflow: "hidden",
        whiteSpace: "pre-wrap",
        overflowWrap: "break-word",
        cursor: editing ? "text" : "inherit",
      }}
    >
      {element.content}
    </div>
  );
}
