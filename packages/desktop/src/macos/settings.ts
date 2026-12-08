/**
 * The app's settings: a catalog of controls, sections, tabs and pages the native Settings
 * window shows, the calls that read and change the values stored in macOS user defaults, and
 * router middleware that hands every request the current values as `ctx.settings`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import { createContextKey } from "@remix-run/fetch-router";
import { isFailure } from "@sdxc/result";

import type { SettingSpec, SettingsPageSpec, SettingsSectionSpec } from "../config.js";

import type { NativeError } from "./call.js";
import type { SFSymbol } from "./sf-symbols.data.js";
import type { PaneNode } from "./ui.js";

import { call } from "./call.js";
import { toWire } from "./wire.js";

/** What any setting holds: a toggle's boolean, a number, or a text or select string. */
export type SettingPrimitive = boolean | number | string;

/** A select whose options are kept as literals, so its value is one of them. */
export interface SelectSpec<Value extends string = string> {
	type: "select";
	label: string;
	default: Value;
	options: { value: Value; label: string }[];
	description?: string;
}

/** A section whose settings keep their literal declarations. */
export interface SectionSpec<
	Settings extends Record<string, SettingSpec | SettingsPageSpec> = Record<
		string,
		SettingSpec | SettingsPageSpec
	>,
> extends SettingsSectionSpec {
	settings: Settings;
}

/** A tab whose settings keep their literal declarations. */
export interface TabSpec<Settings extends Record<string, PaneEntry> = Record<string, PaneEntry>> {
	type: "tab";
	label: string;
	symbol?: SFSymbol;
	settings: Settings;
}

/** A page with its tab's symbol limited to names macOS renders. */
export interface PageSpec extends Omit<SettingsPageSpec, "symbol"> {
	symbol?: SFSymbol;
}

/** What a pane holds: settings, sections of them, and pages shown as rows. */
export type PaneEntry = SettingSpec | SectionSpec | PageSpec;

/** A catalog: one pane of settings and sections, or tabs and page tabs. */
export type SettingsCatalog =
	| Record<string, SettingSpec | SectionSpec>
	| Record<string, TabSpec | PageSpec>;

/** The value a setting declaration holds: a select's is one of its options. */
export type ValueOf<Spec> = Spec extends { type: "toggle" }
	? boolean
	: Spec extends { type: "number" }
		? number
		: Spec extends { type: "select"; options: readonly { value: infer Value }[] }
			? Value
			: Spec extends { type: "text" }
				? string
				: never;

/** `Union` as one intersection, so the settings of every section merge into one record. */
type UnionToIntersection<Union> = (Union extends unknown ? (value: Union) => void : never) extends (
	value: infer Intersection,
) => void
	? Intersection
	: never;

/** The values of the settings declared right in `Entries`. */
type OwnValues<Entries> = {
	[
		Key in keyof Entries & string as Entries[Key] extends { type: "page" | "section" | "tab" }
			? never
			: Key
	]: ValueOf<Entries[Key]>;
};

/** The values of the settings inside the sections of `Entries`. */
type SectionValues<Entries> = UnionToIntersection<
	{
		[Key in keyof Entries]: Entries[Key] extends { type: "section"; settings: infer Settings }
			? OwnValues<Settings>
			: never;
	}[keyof Entries]
>;

/** Every value of one pane by key: its own settings and its sections' settings. */
export type PaneValues<Entries> = {
	[Key in keyof (OwnValues<Entries> & SectionValues<Entries>)]: (OwnValues<Entries> &
		SectionValues<Entries>)[Key];
};

/** Whether `Catalog` lays its settings out in tabs. */
type IsTabbed<Catalog> = [Extract<Catalog[keyof Catalog], { type: "tab" | "page" }>] extends [never]
	? false
	: true;

/** The keys of `Catalog`'s tabs that hold settings. */
type TabKeys<Catalog> = {
	[Key in keyof Catalog & string]: Catalog[Key] extends { type: "tab" } ? Key : never;
}[keyof Catalog & string];

/** The settings of tab `Tab` in `Catalog`. */
type TabSettings<Catalog, Tab> = Tab extends keyof Catalog
	? Catalog[Tab] extends { settings: infer Settings }
		? Settings
		: never
	: never;

/** Every value of `Catalog`: by key in one pane, or by tab and then key. */
export type SettingsValues<Catalog> =
	IsTabbed<Catalog> extends true
		? { [Tab in TabKeys<Catalog>]: PaneValues<TabSettings<Catalog, Tab>> }
		: PaneValues<Catalog>;

/** The keys `Catalog` declares: `key` in one pane, `tab.key` with tabs. */
export type KeyOf<Catalog> =
	IsTabbed<Catalog> extends true
		? {
				[Tab in TabKeys<Catalog>]: `${Tab}.${keyof PaneValues<TabSettings<Catalog, Tab>> & string}`;
			}[TabKeys<Catalog>]
		: keyof PaneValues<Catalog> & string;

/** The value under `Key` in `Catalog`. */
export type ValueAt<Catalog, Key> =
	IsTabbed<Catalog> extends true
		? Key extends `${infer Tab}.${infer Name}`
			? PaneValues<TabSettings<Catalog, Tab>>[Name & keyof PaneValues<TabSettings<Catalog, Tab>>]
			: never
		: PaneValues<Catalog>[Key & keyof PaneValues<Catalog>];

/** The names of `Catalog`'s tabs, settings tabs and page tabs alike. */
export type TabOf<Catalog> = IsTabbed<Catalog> extends true ? keyof Catalog & string : never;

/**
 * Types every call from the app's catalog. Without it keys are any string and values any
 * setting primitive.
 *
 * @example declare module "@sdxc/desktop/macos/settings" { interface SettingsTypes { catalog: typeof settingset } }
 */
// oxlint-disable-next-line typescript/no-empty-interface -- filled by module augmentation
export interface SettingsTypes {}

/** The app's catalog from {@link SettingsTypes}, or `undefined` before it declares one. */
type AppCatalog = SettingsTypes extends { catalog: infer Catalog } ? Catalog : undefined;

/** A key of the app's settings. */
export type SettingKey = AppCatalog extends undefined ? string : KeyOf<AppCatalog>;

/** The value under `Key` in the app's settings. */
export type SettingValue<Key extends string = SettingKey> = AppCatalog extends undefined
	? SettingPrimitive
	: ValueAt<AppCatalog, Key>;

/** Every value of the app's settings, nested by tab when it has tabs. */
export type AllSettings = AppCatalog extends undefined
	? Record<string, SettingPrimitive | Record<string, SettingPrimitive>>
	: SettingsValues<AppCatalog>;

/** A tab of the app's Settings window. */
export type SettingsTab = AppCatalog extends undefined ? string : TabOf<AppCatalog>;

/** The `setting` event: one changed key with its new value, narrowed by `key`. */
export type SettingEvent = {
	[Key in SettingKey]: { key: Key; value: SettingValue<Key> };
}[SettingKey];

/**
 * Keeps the catalog's literal keys, options and layout, so `SettingsTypes` can type every
 * call from it. The same object is the app config's `settings`, which builds the window.
 *
 * @example export default settings.define({ badge: settings.toggle({ label: "Show the count", default: true }) });
 */
export function define<const Catalog extends SettingsCatalog>(catalog: Catalog): Catalog {
	return catalog;
}

/** A switch holding a boolean. */
export function toggle(
	options: Omit<Extract<SettingSpec, { type: "toggle" }>, "type">,
): Extract<SettingSpec, { type: "toggle" }> {
	return { ...options, type: "toggle" };
}

/** A text field. */
export function text(
	options: Omit<Extract<SettingSpec, { type: "text" }>, "type">,
): Extract<SettingSpec, { type: "text" }> {
	return { ...options, type: "text" };
}

/** A pop-up menu of `options`, whose value is one of theirs; `default` must be among them. */
export function select<const Value extends string>(options: {
	label: string;
	default: NoInfer<Value>;
	options: { value: Value; label: string }[];
	description?: string;
}): SelectSpec<Value> {
	return { ...options, type: "select" };
}

/** A number: a slider with both `min` and `max`, else a field with a stepper. */
export function number(
	options: Omit<Extract<SettingSpec, { type: "number" }>, "type">,
): Extract<SettingSpec, { type: "number" }> {
	return { ...options, type: "number" };
}

/**
 * A titled group of settings in a pane. Its keys stay the pane's own: a section adds no
 * part to them, and holds settings and page rows only.
 *
 * @example settings.section("Appearance", { theme: settings.select({ … }) })
 */
export function section<const Settings extends Record<string, SettingSpec | PageSpec>>(
	label: string,
	settings: Settings,
): SectionSpec<Settings> {
	return { type: "section", label, settings };
}

/**
 * A tab of the Settings window, titled `label` with an SF Symbol in the toolbar. It holds
 * settings, sections and page rows; its settings' keys are `tab.key`.
 *
 * @example general: settings.tab({ label: "General", symbol: "gearshape" }, { badge: settings.toggle({ … }) })
 */
export function tab<const Settings extends Record<string, PaneEntry>>(
	options: { label: string; symbol?: SFSymbol },
	settings: Settings,
): TabSpec<Settings> {
	return { ...options, type: "tab", settings };
}

/**
 * One of the app's paths inside the Settings window: a tab at the top of the catalog, a row
 * inside a tab or section. A route answering {@link view} draws natively, any other page in
 * a web view.
 *
 * @example account: settings.page({ label: "Account", symbol: "person.crop.circle", href: "/settings/account" })
 */
export function page(options: Omit<PageSpec, "type">): PageSpec {
	return { ...options, type: "page" };
}

/** The value of `key`, or its default. Fails with `not-found` when the app declares no such setting. */
export async function get<Key extends SettingKey>(
	key: Key,
): Promise<Result<SettingValue<Key>, NativeError>> {
	return call<SettingValue<Key>>("settings", "get", { key });
}

/** Every setting's current value: by key in one pane, by tab and then key with tabs. */
export async function all(): Promise<Result<AllSettings, NativeError>> {
	return call<AllSettings>("settings", "all");
}

/**
 * Stores `value` under `key` and sends a `setting` event; storing the current value does
 * neither. Fails with `not-found` for an undeclared key and `invalid` for a value of the
 * wrong type, outside a number's `min`, `max` or `step`, or not among a select's options.
 */
export async function set<Key extends SettingKey>(
	key: Key,
	value: SettingValue<Key>,
): Promise<Result<void, NativeError>> {
	return call("settings", "set", { key, value });
}

/**
 * Returns `key` to its default, or every setting without a key, sending a `setting` event
 * for each one that changed. Fails with `not-found` for an undeclared key.
 */
export async function reset(key?: SettingKey): Promise<Result<void, NativeError>> {
	return call("settings", "reset", key === undefined ? {} : { key });
}

/**
 * Brings the Settings window forward on `tab`, or on the tab last shown. Fails with
 * `not-found` when the app declares no settings, or no such tab.
 */
export async function open(tab?: SettingsTab): Promise<Result<void, NativeError>> {
	return call("settings", "open", tab === undefined ? {} : { tab });
}

/** The media type of a view tree a Settings page draws natively. */
export const VIEW_TYPE = "application/vnd.sdxc.view+json";

/**
 * A response the Settings window draws as native controls: a page route answers it, and a
 * form in the tree posts to its `action`, whose answer, or the page it redirects to, draws next.
 *
 * @example router.get(routes.settingsAccount, () => settings.view(ui.form("/settings/account", [ui.field("name", { label: "Name" }), ui.button("Save")])));
 */
export function view(tree: PaneNode, init: ResponseInit = {}): Response {
	let headers = new Headers(init.headers);
	headers.set("Content-Type", VIEW_TYPE);
	headers.set("Cache-Control", "no-store");
	return new Response(JSON.stringify(toWire(tree)), { ...init, headers });
}

/** The context key {@link middleware} publishes the current settings under. */
export const Settings: { defaultValue?: AllSettings } = createContextKey<AllSettings>();

/** Publishes the settings as `ctx.settings` beside the key. */
const SETTINGS_PROPERTY = { property: "settings" } as const;

/**
 * Router middleware that reads every setting once per request and publishes them as
 * `ctx.settings`, nested by tab when the catalog has tabs. Outside the app, or when the read
 * fails, the request gets the catalog's defaults.
 *
 * @example let router = createRouter({ middleware: [settings.middleware(settingset)] });
 */
export function middleware<const Catalog extends SettingsCatalog>(
	catalog: Catalog,
): Middleware<{ key: typeof Settings; value: SettingsValues<Catalog>; property: "settings" }> {
	return async (ctx, next) => {
		let read = await all();
		let values = isFailure(read) ? defaults(catalog) : read.data;
		ctx.set(Settings, values as AllSettings, SETTINGS_PROPERTY);
		return next();
	};
}

/** Every declared default of `catalog`, laid out as `all()` answers. */
export function defaults<const Catalog extends SettingsCatalog>(
	catalog: Catalog,
): SettingsValues<Catalog> {
	let entries: [string, DefaultsEntry][] = Object.entries(catalog);
	let tabbed = entries.some(([, entry]) => entry.type === "tab" || entry.type === "page");
	if (!tabbed) return paneDefaults(catalog) as SettingsValues<Catalog>;
	let values: Record<string, Record<string, SettingPrimitive>> = {};
	for (let [name, entry] of entries) {
		if (entry.type === "tab") values[name] = paneDefaults(entry.settings ?? {});
	}
	return values as SettingsValues<Catalog>;
}

/** A catalog entry as {@link defaults} reads it: a setting's default, or the entries it holds. */
interface DefaultsEntry {
	type: string;
	default?: SettingPrimitive;
	settings?: Record<string, DefaultsEntry>;
}

/** The defaults of one pane's settings, its sections' included, by key. */
function paneDefaults(entries: Record<string, DefaultsEntry>): Record<string, SettingPrimitive> {
	let values: Record<string, SettingPrimitive> = {};
	for (let [key, entry] of Object.entries(entries)) {
		if (entry.type === "section") Object.assign(values, paneDefaults(entry.settings ?? {}));
		else if (entry.default !== undefined) values[key] = entry.default;
	}
	return values;
}
