/**
 * The `widgets` native module: a catalog of the WidgetKit widgets the app offers, the calls
 * that set, read and clear what each one shows, and the `ui` builders of the view trees the
 * built-in layout draws. The host stores the data where the widget extension reads it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WidgetData, WidgetFamily, WidgetSpec, WidgetStyle, WidgetView } from "../config.js";

import type { NativeError } from "./call.js";
import type { SFSymbol } from "./sf-symbols.data.js";

import { call } from "./call.js";

/** The built-in layout's styles, with `symbol` limited to names macOS renders. */
export interface WidgetStyleOptions extends Omit<WidgetStyle.Options, "symbol"> {
	symbol?: SFSymbol;
}

/** One widget of a catalog: its spec, styled for the built-in layout or drawn by its own view. */
export interface WidgetDefinition extends Omit<WidgetSpec, "view"> {
	view?: WidgetStyleOptions | WidgetView;
}

/** A catalog entry: its definition, named after the key `define()` filed it under. */
export type NamedWidget<
	Name extends string = string,
	Definition extends WidgetDefinition = WidgetDefinition,
> = Definition & { name: Name };

/** The catalog `define()` answers: every widget named after its key. */
export type WidgetCatalog<
	Definitions extends Record<string, WidgetDefinition> = Record<string, WidgetDefinition>,
> = {
	[Name in keyof Definitions & string]: NamedWidget<Name, Definitions[Name]>;
};

/** The sizes `Widget` comes in: its declared families, or all three for an empty list. */
export type FamilyOf<Widget extends WidgetDefinition> = Widget["families"] extends readonly []
	? WidgetFamily
	: Widget["families"][number];

/** The keys of the images `Widget` bundles, which its view trees may show. */
export type ImageOf<Widget> = Widget extends { view: { images: infer Images } }
	? keyof Images & string
	: never;

/** The fields of the built-in layout, with `value` also given as a number. */
export interface WidgetContent extends Omit<WidgetData, "value"> {
	/** A large figure, such as a count; a number shows as its decimal text. */
	value?: string | number;
	/** Set only on view tree nodes, which tells the two kinds of data apart. */
	type?: never;
}

/** Where a node sits inside a frame or a `zstack`. */
export type WidgetAlignment =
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
export interface WidgetFrame {
	width?: number;
	height?: number;
	maxWidth?: number | "infinity";
	maxHeight?: number | "infinity";
	align?: WidgetAlignment;
}

/** What every node takes. `color` paints text, symbols and a gauge; `href` opens an app path. */
export interface WidgetModifiers {
	/** Points of space on every side. */
	padding?: number;
	color?: WidgetStyle.Color;
	background?: WidgetStyle.Color;
	frame?: WidgetFrame;
	opacity?: number;
	/** The app path a click on this node opens, starting with `/`; medium and large sizes only. */
	href?: string;
}

/** A system text style, which scales with the widget's size and the person's settings. */
export type WidgetFont =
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
export interface WidgetTextStyle extends WidgetModifiers {
	font?: WidgetFont;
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
export interface VStackNode<Image extends string = string> extends WidgetModifiers {
	type: "vstack";
	children: WidgetNode<Image>[];
	align?: "leading" | "center" | "trailing";
	spacing?: number;
}

/** Children laid out leading to trailing, aligned along the vertical axis. */
export interface HStackNode<Image extends string = string> extends WidgetModifiers {
	type: "hstack";
	children: WidgetNode<Image>[];
	align?: "top" | "center" | "bottom";
	spacing?: number;
}

/** Children layered back to front, the first one at the back. */
export interface ZStackNode<Image extends string = string> extends WidgetModifiers {
	type: "zstack";
	children: WidgetNode<Image>[];
	align?: WidgetAlignment;
}

export interface TextNode extends WidgetTextStyle {
	type: "text";
	text: string;
}

/** An SF Symbol, sized like text, or a bundled image, scaled to fit. */
export type ImageNode<Image extends string = string> = WidgetModifiers & {
	type: "image";
	/** The symbol's point size, or the image's height. */
	size?: number;
} & ({ symbol: SFSymbol } | { image: Image });

/** Space that grows to push its siblings apart. */
export interface SpacerNode extends WidgetModifiers {
	type: "spacer";
	min?: number;
}

export interface DividerNode extends WidgetModifiers {
	type: "divider";
}

/** A value from 0 to 1, as a ring or a bar, tinted by `color`. */
export interface GaugeNode extends WidgetModifiers {
	type: "gauge";
	value: number;
	style?: "ring" | "bar";
	label?: string;
}

/**
 * A moment as text that macOS keeps current without a `set()`: `relative` ("in 5 min"),
 * `timer` (a ticking countdown or count-up), `time` or `date`.
 */
export interface DateNode extends WidgetTextStyle {
	type: "date";
	/** Milliseconds since the epoch. */
	date: number;
	style: "relative" | "timer" | "time" | "date";
}

/** A view tree node; `Image` names the bundled images it may show. */
export type WidgetNode<Image extends string = string> =
	| VStackNode<Image>
	| HStackNode<Image>
	| ZStackNode<Image>
	| TextNode
	| ImageNode<Image>
	| SpacerNode
	| DividerNode
	| GaugeNode
	| DateNode;

/**
 * A view tree for every size, or one per size; a size without its own tree draws the
 * nearest smaller one, else the nearest larger one.
 */
export type WidgetLayout<
	Image extends string = string,
	Family extends WidgetFamily = WidgetFamily,
> = WidgetNode<Image> | Partial<Record<Family, WidgetNode<Image>>>;

/** What `set()` takes for `Widget`: its own view's data, or the built-in layout's fields or tree. */
export type DataOf<Widget extends WidgetDefinition> = Widget extends {
	view: WidgetView<infer Data>;
}
	? Data
	: WidgetContent | WidgetLayout<ImageOf<Widget>, FamilyOf<Widget>>;

/** What `get()` answers for `Widget`: what was set, with numbers and colors as stored. */
export type StoredOf<Widget extends WidgetDefinition> = Widget extends {
	view: WidgetView<infer Data>;
}
	? Data
	: WidgetData | WidgetLayout<ImageOf<Widget>, FamilyOf<Widget>>;

/**
 * Names every widget after its key and keeps its literal families and image keys, so `set()`
 * and `placed()` are typed per widget. The same object is the app config's `widgets`.
 *
 * @example export default widgets.define({ recent: { title: "Recent notes", description: "Your latest notes.", families: ["small", "medium"], view: { tint: "orange" } } });
 */
export function define<const Definitions extends Record<string, WidgetDefinition>>(
	definitions: Definitions,
): WidgetCatalog<Definitions> {
	let catalog: Record<string, NamedWidget> = {};
	for (let [name, definition] of Object.entries(definitions)) {
		catalog[name] = { ...(toWire(definition) as WidgetDefinition), name };
	}
	return catalog as WidgetCatalog<Definitions>;
}

/**
 * A widget drawn by the app's own SwiftUI view in `swift`, a path from the config's folder.
 * The file declares a `DesktopWidgetView` named after it, whose `Content` decodes `Data`.
 *
 * @example view: widgets.view<{ words: number }>("widgets/Stats.swift")
 */
export function view<Data>(swift: string): WidgetView<Data> {
	return { swift };
}

/**
 * Stores `data` as everything `widget` shows, replacing what it showed before, and redraws
 * every placed copy. Fails with `not-found` for a widget the app was built without, `invalid`
 * for a field, node or color the widget cannot draw, and `failed` when it cannot be written.
 *
 * @example await widgets.set(widgetset.recent, { title: "Notes", value: notes.length, href: "/" });
 * @example await widgets.set(widgetset.recent, ui.vstack([ui.text("Today", { font: "headline" }), ui.gauge(0.6)]));
 */
export async function set<Widget extends NamedWidget>(
	widget: Widget,
	data: DataOf<Widget>,
): Promise<Result<void, NativeError>> {
	return call("widgets", "set", { kind: widget.name, data: toWire(withTextValue(widget, data)) });
}

/**
 * What `widget` shows now, or `null` while it shows its gallery title and description.
 * Fails with `not-found` for a widget the app was built without.
 */
export async function get<Widget extends NamedWidget>(
	widget: Widget,
): Promise<Result<StoredOf<Widget> | null, NativeError>> {
	let result = await call<StoredOf<Widget> | null | undefined>("widgets", "get", {
		kind: widget.name,
	});
	if (isFailure(result)) return result;
	return success(result.data ?? null);
}

/**
 * Drops what `widget` shows, so every placed copy returns to its gallery title and
 * description, as after signing out. Succeeds for a widget that holds no data.
 */
async function remove(widget: NamedWidget): Promise<Result<void, NativeError>> {
	return call("widgets", "delete", { kind: widget.name });
}

export { remove as delete };

/**
 * The sizes of `widget` the person has placed on the desktop or in Notification Center,
 * each listed once, smallest first; empty when none is placed, so work for it can wait.
 *
 * @example let sizes = await widgets.placed(widgetset.recent);
 */
export async function placed<Widget extends NamedWidget>(
	widget: Widget,
): Promise<Result<FamilyOf<Widget>[], NativeError>> {
	return call<FamilyOf<Widget>[]>("widgets", "placed", { kind: widget.name });
}

/** Options of a stack: its alignment and spacing, and every node's modifiers. */
type StackOptions<Node extends { align?: unknown; spacing?: unknown }> = Omit<
	Node,
	"type" | "children"
>;

/**
 * The builders of view trees for the built-in layout. Each answers a plain node, so a tree
 * may also be written as objects; `set()` checks it and the widget draws it in SwiftUI.
 *
 * @example ui.vstack([ui.text("3", { font: "largeTitle", design: "rounded" }), ui.text("notes", { color: "secondary" })], { align: "leading" })
 */
export const ui = {
	vstack<Image extends string = never>(
		children: WidgetNode<Image>[],
		options: StackOptions<VStackNode> = {},
	): VStackNode<Image> {
		return { ...options, type: "vstack", children };
	},
	hstack<Image extends string = never>(
		children: WidgetNode<Image>[],
		options: StackOptions<HStackNode> = {},
	): HStackNode<Image> {
		return { ...options, type: "hstack", children };
	},
	zstack<Image extends string = never>(
		children: WidgetNode<Image>[],
		options: Omit<ZStackNode, "type" | "children"> = {},
	): ZStackNode<Image> {
		return { ...options, type: "zstack", children };
	},
	text(text: string, options: WidgetTextStyle = {}): TextNode {
		return { ...options, type: "text", text };
	},
	/** An SF Symbol (`{ symbol }`) or a key of the widget's `view.images` (`{ image }`). */
	image<const Image extends string = never>(
		source: { symbol: SFSymbol } | { image: Image },
		options: WidgetModifiers & { size?: number } = {},
	): ImageNode<Image> {
		return { ...options, ...source, type: "image" };
	},
	spacer(options: Omit<SpacerNode, "type"> = {}): SpacerNode {
		return { ...options, type: "spacer" };
	},
	divider(options: WidgetModifiers = {}): DividerNode {
		return { ...options, type: "divider" };
	},
	/** `value` is clamped to 0–1 by the widget. */
	gauge(value: number, options: Omit<GaugeNode, "type" | "value"> = {}): GaugeNode {
		return { ...options, type: "gauge", value };
	},
	date(
		date: Date | number,
		options: Omit<DateNode, "type" | "date" | "style"> & { style: DateNode["style"] },
	): DateNode {
		return { ...options, type: "date", date: typeof date === "number" ? date : date.getTime() };
	},
};

/** The built-in layout's fields with a number `value` as its decimal text; other data as given. */
function withTextValue(widget: WidgetDefinition, data: unknown): unknown {
	if (isCustom(widget) || typeof data !== "object" || data === null) return data;
	let value = (data as { value?: unknown }).value;
	return typeof value === "number" ? { ...data, value: String(value) } : data;
}

/** Whether `widget` is drawn by the app's own SwiftUI view. */
function isCustom(widget: WidgetDefinition): boolean {
	return typeof widget.view === "object" && "swift" in widget.view;
}

/**
 * `value` as plain JSON for the bridge and the config: a `Color` (anything with `toRgb()`)
 * becomes its sRGB channels, which the widget reads like any other color.
 */
function toWire(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(toWire);
	if (typeof value !== "object" || value === null) return value;
	let convertible = value as Partial<WidgetStyle.Convertible>;
	if (typeof convertible.toRgb === "function") return convertible.toRgb();
	let plain: Record<string, unknown> = {};
	for (let [key, item] of Object.entries(value)) plain[key] = toWire(item);
	return plain;
}
