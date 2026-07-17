/**
 * The constrained design system for the deck.
 *
 * The whole point: nobody hand-picks fonts, sizes, or colours while editing.
 * Every text element references one of these named styles, every colour comes
 * from the token map, and every coordinate lives in a fixed 1600 x 900 space
 * that gets scaled to fit the screen. This keeps a multi-author deck coherent.
 */

export type TextStyleName =
  | "display"
  | "heading"
  | "subheading"
  | "body"
  | "caption"
  | "label"
  | "code"
  | "quote";

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  fontWeight: number;
  letterSpacing?: number;
  textTransform?: "uppercase" | "none";
  italic?: boolean;
}

export const textStyles: Record<TextStyleName, TextStyle> = {
  display: {
    fontFamily: "'Instrument Serif', Georgia, serif",
    fontSize: 88,
    lineHeight: 0.95,
    fontWeight: 400,
  },
  heading: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontSize: 48,
    lineHeight: 1.05,
    fontWeight: 600,
    letterSpacing: -0.5,
  },
  subheading: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontSize: 28,
    lineHeight: 1.2,
    fontWeight: 500,
  },
  body: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontSize: 21,
    lineHeight: 1.45,
    fontWeight: 400,
  },
  caption: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontSize: 15,
    lineHeight: 1.35,
    fontWeight: 400,
  },
  label: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontSize: 13,
    lineHeight: 1.2,
    fontWeight: 600,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  code: {
    fontFamily: "'Geist Mono', ui-monospace, monospace",
    fontSize: 18,
    lineHeight: 1.4,
    fontWeight: 400,
  },
  quote: {
    fontFamily: "'Instrument Serif', Georgia, serif",
    fontSize: 44,
    lineHeight: 1.15,
    fontWeight: 400,
    italic: true,
  },
};

export const textStyleOrder: TextStyleName[] = [
  "display",
  "heading",
  "subheading",
  "body",
  "caption",
  "label",
  "code",
  "quote",
];

export type ColorToken =
  | "workspace"
  | "slide"
  | "surface"
  | "text"
  | "muted"
  | "border"
  | "accent";

export const colors: Record<ColorToken, string> = {
  workspace: "#deded9",
  slide: "#f6f6f2",
  surface: "#e9e9e4",
  text: "#171715",
  muted: "#74746e",
  border: "#cecec7",
  accent: "#2848d8",
};

export type BackgroundToken = "slide" | "surface" | "text" | "accent";

/** Background token → { fill, defaultText } so dark backgrounds flip text colour. */
export const backgrounds: Record<
  BackgroundToken,
  { fill: string; text: ColorToken }
> = {
  slide: { fill: colors.slide, text: "text" },
  surface: { fill: colors.surface, text: "text" },
  text: { fill: colors.text, text: "slide" },
  accent: { fill: colors.accent, text: "slide" },
};

export const layout = {
  slideWidth: 1600,
  slideHeight: 900,
  margin: 72,
  grid: 8,
  radiusSmall: 8,
  radiusMedium: 16,
  radiusLarge: 28,
} as const;

export const ASPECT_RATIO = layout.slideWidth / layout.slideHeight;

/** Resolve a text style into concrete CSS properties. */
export function textStyleToCss(name: TextStyleName): React.CSSProperties {
  const style = textStyles[name] ?? textStyles.body;
  return {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    lineHeight: style.lineHeight,
    fontWeight: style.fontWeight,
    letterSpacing: style.letterSpacing ? `${style.letterSpacing}px` : undefined,
    textTransform: style.textTransform,
    fontStyle: style.italic ? "italic" : "normal",
  };
}
