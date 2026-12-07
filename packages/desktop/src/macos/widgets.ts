/**
 * The `widgets` native module: a catalog of the WidgetKit widgets the app offers, and the
 * calls that set, read and clear what each one shows, as fields or as a view tree from
 * `@sdxc/desktop/macos/ui`. The host stores the data where the widget extension reads it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WidgetData, WidgetFamily, WidgetSpec, WidgetStyle, WidgetView } from "../config.js";

import type { NativeError } from "./call.js";
import type { SFSymbol } from "./sf-symbols.data.js";
import type { DisplayNode } from "./ui.js";

import { call } from "./call.js";
import { toWire } from "./wire.js";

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

/**
 * A view tree for every size, or one per size; a size without its own tree draws the
 * nearest smaller one, else the nearest larger one.
 */
export type WidgetLayout<
	Image extends string = string,
	Family extends WidgetFamily = WidgetFamily,
> = DisplayNode<Image> | Partial<Record<Family, DisplayNode<Image>>>;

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
