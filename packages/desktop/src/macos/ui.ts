/**
 * View trees: plain JSON nodes that the host draws as SwiftUI, built with these functions or
 * written as objects. Widgets show the display nodes; panes of the Settings window also take
 * the input nodes, which post forms, run commands and edit settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WidgetStyle } from "../config.js";

import type { SFSymbol } from "./sf-symbols.data.js";

/**
 * A color: a system color, `#rgb`, `#rrggbb` or `#rrggbbaa`, sRGB channels, a value with
 * `toRgb()` such as a `Color` from `@sdxc/color`, or `{ light, dark }`.
 */
export type Color = WidgetStyle.Color;

/** Where a node sits inside a frame or a `zstack`. */
export type Alignment =
	| "center"
	| "top"
	| "bottom"
	| "leading"
	| "trailing"
	| "top-leading"
	| "top-trailing"
	| "bottom-leading"
	| "bottom-trailing";

/** A node's size: fixed points, or `"infinity"` to take all the room there is. */
export interface Frame {
	width?: number;
	height?: number;
	maxWidth?: number | "infinity";
	maxHeight?: number | "infinity";
	align?: Alignment;
}

/** What every node takes. `color` paints text, symbols and gauges, and passes to children. */
export interface Modifiers {
	/** Points of space on every side. */
	padding?: number;
	color?: Color;
	background?: Color;
	frame?: Frame;
	opacity?: number;
	/**
	 * The app path a click on this node opens, starting with `/`: a widget opens it in the app
	 * (medium and large sizes only), a Settings pane shows it in place.
	 */
	href?: string;
}

/** A system text style, which scales with the person's text size settings. */
export type Font =
	| "largeTitle"
	| "title"
	| "title2"
	| "title3"
	| "headline"
	| "subheadline"
	| "body"
	| "callout"
	| "footnote"
	| "caption"
	| "caption2";

/** How text is set: a system style, or a point `size`, with a weight and design on either. */
export interface TextStyle extends Modifiers {
	font?: Font;
	size?: number;
	weight?:
		| "ultraLight"
		| "thin"
		| "light"
		| "regular"
		| "medium"
		| "semibold"
		| "bold"
		| "heavy"
		| "black";
	design?: "default" | "rounded" | "monospaced" | "serif";
	lineLimit?: number;
	align?: "leading" | "center" | "trailing";
}

/** Children laid out top to bottom, aligned along the horizontal axis. */
export interface VStackNode<Child = AnyNode> extends Modifiers {
	type: "vstack";
	children: Child[];
	align?: "leading" | "center" | "trailing";
	spacing?: number;
}

/** Children laid out leading to trailing, aligned along the vertical axis. */
export interface HStackNode<Child = AnyNode> extends Modifiers {
	type: "hstack";
	children: Child[];
	align?: "top" | "center" | "bottom";
	spacing?: number;
}

/** Children layered back to front, the first one at the back. */
export interface ZStackNode<Child = AnyNode> extends Modifiers {
	type: "zstack";
	children: Child[];
	align?: Alignment;
}

export interface TextNode extends TextStyle {
	type: "text";
	text: string;
}

/** An SF Symbol, sized like text, or a bundled image (widgets only), scaled to fit. */
export type ImageNode<Image extends string = string> = Modifiers & {
	type: "image";
	/** The symbol's point size, or the image's height. */
	size?: number;
} & ({ symbol: SFSymbol } | { image: Image });

/** Space that grows to push its siblings apart. */
export interface SpacerNode extends Modifiers {
	type: "spacer";
	min?: number;
}

export interface DividerNode extends Modifiers {
	type: "divider";
}

/** A value from 0 to 1, as a ring or a bar, tinted by `color`. */
export interface GaugeNode extends Modifiers {
	type: "gauge";
	value: number;
	style?: "ring" | "bar";
	label?: string;
}

/**
 * A moment as text that macOS keeps current: `relative` ("in 5 min"), `timer` (a ticking
 * countdown or count-up), `time` or `date`.
 */
export interface DateNode extends TextStyle {
	type: "date";
	/** Milliseconds since the epoch. */
	date: number;
	style: "relative" | "timer" | "time" | "date";
}

/** A node that only shows something; `Image` names the bundled images it may show. */
export type DisplayNode<Image extends string = string> =
	| VStackNode<DisplayNode<Image>>
	| HStackNode<DisplayNode<Image>>
	| ZStackNode<DisplayNode<Image>>
	| TextNode
	| ImageNode<Image>
	| SpacerNode
	| DividerNode
	| GaugeNode
	| DateNode;

/** Any node a builder takes as a child. */
type AnyNode = DisplayNode | VStackNode<unknown> | HStackNode<unknown> | ZStackNode<unknown>;

/** Options of a stack: its alignment and spacing, and every node's modifiers. */
type StackOptions<Node> = Omit<Node, "type" | "children">;

/**
 * Children laid out top to bottom.
 *
 * @example ui.vstack([ui.text("3", { font: "largeTitle" }), ui.text("notes", { color: "secondary" })], { align: "leading" })
 */
export function vstack<Child extends AnyNode>(
	children: Child[],
	options: StackOptions<VStackNode> = {},
): VStackNode<Child> {
	return { ...options, type: "vstack", children };
}

/** Children laid out leading to trailing. */
export function hstack<Child extends AnyNode>(
	children: Child[],
	options: StackOptions<HStackNode> = {},
): HStackNode<Child> {
	return { ...options, type: "hstack", children };
}

/** Children layered back to front, the first one at the back. */
export function zstack<Child extends AnyNode>(
	children: Child[],
	options: StackOptions<ZStackNode> = {},
): ZStackNode<Child> {
	return { ...options, type: "zstack", children };
}

export function text(text: string, options: TextStyle = {}): TextNode {
	return { ...options, type: "text", text };
}

/**
 * An SF Symbol (`{ symbol }`), or a key of a widget's `view.images` (`{ image }`), which a
 * widget's `set()` checks against the images it bundles.
 */
export function image<const Image extends string = never>(
	source: { symbol: SFSymbol } | { image: Image },
	options: Modifiers & { size?: number } = {},
): ImageNode<Image> {
	return { ...options, ...source, type: "image" };
}

export function spacer(options: Omit<SpacerNode, "type"> = {}): SpacerNode {
	return { ...options, type: "spacer" };
}

export function divider(options: Modifiers = {}): DividerNode {
	return { ...options, type: "divider" };
}

/** `value` is clamped to 0–1 when drawn. */
export function gauge(value: number, options: Omit<GaugeNode, "type" | "value"> = {}): GaugeNode {
	return { ...options, type: "gauge", value };
}

export function date(
	date: Date | number,
	options: Omit<DateNode, "type" | "date" | "style"> & { style: DateNode["style"] },
): DateNode {
	return { ...options, type: "date", date: typeof date === "number" ? date : date.getTime() };
}
