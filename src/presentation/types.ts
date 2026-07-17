import type { BackgroundToken, ColorToken, TextStyleName } from "./theme";

/** All coordinates below are in the logical 1600 x 900 slide space. */

export interface BaseElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TextAlign = "left" | "center" | "right";

export interface TextElement extends BaseElement {
  type: "text";
  /** Which design-system style this text uses. This is the only "formatting". */
  textStyle: TextStyleName;
  content: string;
  align?: TextAlign;
  /** Optional colour override, but only from the token palette. */
  color?: ColorToken;
}

export type ImageFit = "cover" | "contain";

export interface ImageElement extends BaseElement {
  type: "image";
  /** Asset filename relative to src/presentation/assets (e.g. "mcp-diagram.svg"). */
  src: string;
  fit: ImageFit;
  alt?: string;
  radius?: "none" | "small" | "medium" | "large";
}

export type SlideElement = TextElement | ImageElement;

export interface Slide {
  id: string;
  title: string;
  background: BackgroundToken;
  elements: SlideElement[];
}

export interface Manifest {
  title: string;
  slides: string[];
}
