/**
 * View trees: plain JSON nodes that the host draws as SwiftUI, built with these functions or
 * written as objects. Widgets show the display nodes; Settings pages also take the input
 * nodes, which post forms, send commands and edit settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WidgetStyle } from "../config.js";

import type { SettingKey } from "./settings.js";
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

/**
 * Children that post their fields to `action`, an app path, when a button inside is clicked;
 * the answer, or the page it redirects to, draws next. Settings pages only.
 */
export interface FormNode<Child = AnyNode> extends Modifiers {
	type: "form";
	action: string;
	children: Child[];
	spacing?: number;
}

/** A text field posting its text under `name`; `secure` hides what is typed. Settings pages only. */
export interface FieldNode extends Modifiers {
	type: "field";
	name: string;
	label?: string;
	value?: string;
	placeholder?: string;
	secure?: boolean;
}

/** A switch posting `on` under `name` while on, and nothing while off. Settings pages only. */
export interface ToggleNode extends Modifiers {
	type: "toggle";
	name: string;
	label: string;
	value?: boolean;
}

/** A pop-up menu posting the chosen option's value under `name`. Settings pages only. */
export interface PickerNode extends Modifiers {
	type: "picker";
	name: string;
	label: string;
	options: { value: string; label: string }[];
	value?: string;
}

/**
 * A button. With `command` it sends that `command` event (source `settings`); with `href` it
 * shows that path; inside a form it posts the form, adding `name=value` when given.
 * Settings pages only.
 */
export interface ButtonNode extends Modifiers {
	type: "button";
	label: string;
	name?: string;
	value?: string;
	command?: string;
	role?: "destructive" | "cancel";
	/** Draws the button in the accent color, as a form's main action. */
	prominent?: boolean;
}

/** The native control of a declared setting, which stores its value as the Settings window does. */
export interface SettingNode<Key extends string = SettingKey> extends Modifiers {
	type: "setting";
	key: Key;
}

/** A node a Settings page draws: every display node but bundled images, and the inputs. */
export type PaneNode =
	| VStackNode<PaneNode>
	| HStackNode<PaneNode>
	| ZStackNode<PaneNode>
	| FormNode<PaneNode>
	| TextNode
	| ImageNode<never>
	| SpacerNode
	| DividerNode
	| GaugeNode
	| DateNode
	| FieldNode
	| ToggleNode
	| PickerNode
	| ButtonNode
	| SettingNode<SettingKey>;

/** Any node a builder takes as a child. */
type AnyNode =
	| DisplayNode
	| PaneNode
	| VStackNode<unknown>
	| HStackNode<unknown>
	| ZStackNode<unknown>
	| FormNode<unknown>;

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

/**
 * Fields that post to `action` when a button inside is clicked.
 *
 * @example ui.form("/settings/account", [ui.field("name", { label: "Name", value: user.name }), ui.button("Save", { prominent: true })])
 */
export function form<Child extends AnyNode>(
	action: string,
	children: Child[],
	options: Omit<FormNode, "type" | "action" | "children"> = {},
): FormNode<Child> {
	return { ...options, type: "form", action, children };
}

export function field(name: string, options: Omit<FieldNode, "type" | "name"> = {}): FieldNode {
	return { ...options, type: "field", name };
}

export function toggle(name: string, options: Omit<ToggleNode, "type" | "name">): ToggleNode {
	return { ...options, type: "toggle", name };
}

export function picker(name: string, options: Omit<PickerNode, "type" | "name">): PickerNode {
	return { ...options, type: "picker", name };
}

/** @example ui.button("Sign out", { command: "sign-out", role: "destructive" }) */
export function button(
	label: string,
	options: Omit<ButtonNode, "type" | "label"> = {},
): ButtonNode {
	return { ...options, type: "button", label };
}

/** The control a declared setting shows in the Settings window, here inside a page. */
export function setting<const Key extends SettingKey>(
	key: Key,
	options: Modifiers = {},
): SettingNode<Key> {
	return { ...options, type: "setting", key };
}
