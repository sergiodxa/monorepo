/**
 * The `widgets` native module: a catalog of the WidgetKit widgets the app offers, and the
 * calls that set, read and clear what each one shows. The host stores the data where the
 * widget extension reads it, so a widget shows the app's state even while the app is closed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WidgetData, WidgetFamily } from "../config.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** One widget of a catalog, as the widget gallery lists it. */
export interface WidgetDefinition {
	/** The widget's name in the gallery, and what it shows until the first `set()`. */
	title: string;
	description: string;
	/** The sizes the gallery offers; an empty list offers all three. */
	families: WidgetFamily[];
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

/** What `set()` takes: a widget's data, with `value` also given as a number. */
export interface WidgetContent extends Omit<WidgetData, "value"> {
	/** A large figure, such as a count; a number shows as its decimal text. */
	value?: string | number;
}

/**
 * Names every widget after its key and keeps its literal families, so `placed()` answers
 * only declared sizes. The same object is the app config's `widgets`, which builds the extension.
 *
 * @example export default widgets.define({ recent: { title: "Recent notes", description: "Your latest notes.", families: ["small", "medium"] } });
 */
export function define<const Definitions extends Record<string, WidgetDefinition>>(
	definitions: Definitions,
): WidgetCatalog<Definitions> {
	let catalog: Record<string, NamedWidget> = {};
	for (let [name, definition] of Object.entries(definitions)) {
		catalog[name] = { ...definition, name };
	}
	return catalog as WidgetCatalog<Definitions>;
}

/**
 * Stores `content` as everything `widget` shows, replacing what it showed before, and
 * redraws every placed copy. Fails with `not-found` for a widget the app was built without,
 * `invalid` for a field of the wrong type or an `href` outside the app's paths, and `failed`
 * when the data cannot be written.
 *
 * @example await widgets.set(widgetset.recent, { title: "Notes", value: notes.length, href: "/" });
 */
export async function set(
	widget: NamedWidget,
	content: WidgetContent,
): Promise<Result<void, NativeError>> {
	let data: WidgetData =
		typeof content.value === "number"
			? { ...content, value: String(content.value) }
			: (content as WidgetData);
	return call("widgets", "set", { kind: widget.name, data });
}

/**
 * What `widget` shows now, or `null` while it shows its gallery title and description.
 * Fails with `not-found` for a widget the app was built without.
 */
export async function get(widget: NamedWidget): Promise<Result<WidgetData | null, NativeError>> {
	let result = await call<WidgetData | null | undefined>("widgets", "get", { kind: widget.name });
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
