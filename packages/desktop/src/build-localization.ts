/**
 * Resolves a localized config's message keys in every language it ships and writes what
 * macOS reads per language: `<lang>.lproj/app.json`, `InfoPlist.strings`, `ServicesMenu.strings`,
 * the intents' `Localizable.strings` and `AppShortcuts.strings`, and the host's own text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { MessageFormat, parse } from "@sdxc/messageformat";
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type {
	AppConfig,
	HostStrings,
	LocalizationSpec,
	MenuItemSpec,
	MessageTree,
	SettingsSpec,
} from "./config.js";

import { HOST_TEXT, HOST_TRANSLATIONS } from "./host-text.js";
import { appJson } from "./navigation-config.js";
import { usageDescriptions } from "./privacy.js";

/** The placeholder a phrase uses for the app's name, which Siri requires in every phrase. */
export const APP_PLACEHOLDER = "{app}";

/** One shipped language: the config with every label in it, and the host's text. */
export interface LocaleBuild {
	locale: string;
	config: AppConfig;
	host: HostStrings;
}

/** Every shipped language, the source first, which is also the bundle's development region. */
export interface LocalizedBuild {
	source: string;
	locales: LocaleBuild[];
}

/** Turns one label, found at `path`, into its text; a phrase keeps `{app}` for Siri. */
type Resolve = (key: string, path: string, phrase?: boolean) => string;

/**
 * Every language of `config.localization` with its labels resolved, or `null` for a config
 * without one, whose labels are already text. Fails listing every label that names no source
 * message, every language missing one, every message that does not format, and missing host text.
 */
export function localizeConfig(config: AppConfig): Result<LocalizedBuild | null, Error> {
	let spec = config.localization;
	if (spec === undefined) return success(null);
	let problems = new Set<string>();
	if (spec.messages[spec.source] === undefined) {
		problems.add(`localization names ${spec.source} as its source but has no messages for it`);
	}
	let languages = [spec.source, ...Object.keys(spec.messages).filter((tag) => tag !== spec.source)];
	let locales = languages.map((locale) => ({
		locale,
		config: translateConfig(config, resolver(spec, locale, config.name, problems)),
		host: hostStrings(spec, locale, problems),
	}));
	if (problems.size > 0) {
		return failure(
			new Error(`The localized labels cannot be built:\n  ${[...problems].join("\n  ")}`),
		);
	}
	return success({ source: spec.source, locales });
}

/** The resolver for `locale`, recording each problem once and answering the key in its place. */
function resolver(
	spec: LocalizationSpec,
	locale: string,
	app: string,
	problems: Set<string>,
): Resolve {
	let source = spec.messages[spec.source] ?? {};
	let messages = spec.messages[locale] ?? {};
	return (key, path, phrase = false) => {
		if (typeof messageAt(source, key) !== "string") {
			problems.add(
				`${path}: ${JSON.stringify(key)} is no message of ${spec.source}; write every label as t(key)`,
			);
			return key;
		}
		let message = messageAt(messages, key);
		if (typeof message !== "string") {
			problems.add(`${path}: ${locale} has no message ${key}`);
			return key;
		}
		let text = formatMessage(locale, message, { app: phrase ? APP_PLACEHOLDER : app });
		if (isFailure(text)) {
			problems.add(`${path}: ${locale} ${key} does not format: ${text.error.message}`);
			return key;
		}
		return text.data;
	};
}

/** The message or subtree at the dotted `key`. */
function messageAt(tree: MessageTree, key: string): string | MessageTree | undefined {
	let node: string | MessageTree | undefined = tree;
	for (let part of key.split(".")) {
		if (node === undefined || typeof node === "string") return undefined;
		node = node[part];
	}
	return node;
}

/** `message` as plain text, failing on a syntax error or a value it reads besides `values`. */
export function formatMessage(
	locale: string,
	message: string,
	values: Record<string, string>,
): Result<string, Error> {
	let parsed = parse(message);
	if (isFailure(parsed)) return parsed;
	let format = wrap(() => new MessageFormat(locale, parsed.data, { bidiIsolation: "none" }));
	if (isFailure(format)) return format;
	let errors: Error[] = [];
	let text = format.data.format(values, (error) => errors.push(error));
	let [error] = errors;
	return error === undefined ? success(text) : failure(error);
}

/** The host's text in `locale`: the app's own, else this package's for it or its language. */
function hostStrings(spec: LocalizationSpec, locale: string, problems: Set<string>): HostStrings {
	let language = locale.split("-")[0] ?? locale;
	let strings =
		spec.host?.[locale] ?? HOST_TRANSLATIONS[locale] ?? HOST_TRANSLATIONS[language] ?? null;
	let missing = HOST_TEXT.filter((text) => typeof strings?.[text] !== "string");
	if (strings === null || missing.length > 0) {
		problems.add(
			`${locale} has no host text for ${missing.map((text) => JSON.stringify(text)).join(", ")}; pass it as localize()'s host.${locale}`,
		);
	}
	return strings ?? HOST_TRANSLATIONS["en"] ?? ({} as HostStrings);
}

/** A copy of `config` with every label `resolve` turned into text, and no `localization`. */
function translateConfig(config: AppConfig, resolve: Resolve): AppConfig {
	let copy: AppConfig = structuredClone({ ...config, localization: undefined });
	delete copy.localization;
	for (let [id, command] of Object.entries(copy.commands ?? {})) {
		command.label = resolve(command.label, `commands.${id}.label`);
	}
	for (let [index, menu] of (copy.menus ?? []).entries()) {
		menu.label = resolve(menu.label, `menus.${index}.label`);
		translateItems(menu.items, `menus.${index}.items`, resolve);
	}
	translateItems(copy.dockMenu ?? [], "dockMenu", resolve);
	for (let [name, items] of Object.entries(copy.contextMenus ?? {})) {
		translateItems(items, `contextMenus.${name}`, resolve);
	}
	if (copy.statusItem !== undefined) {
		let { statusItem } = copy;
		if (statusItem.title !== undefined) {
			statusItem.title = resolve(statusItem.title, "statusItem.title");
		}
		translateItems(statusItem.items, "statusItem.items", resolve);
	}
	translateSettings(copy.settings ?? {}, "settings", resolve);
	for (let [kind, widget] of Object.entries(copy.widgets ?? {})) {
		widget.title = resolve(widget.title, `widgets.${kind}.title`);
		widget.description = resolve(widget.description, `widgets.${kind}.description`);
	}
	for (let [index, type] of (copy.fileTypes ?? []).entries()) {
		type.name = resolve(type.name, `fileTypes.${index}.name`);
	}
	for (let [name, service] of Object.entries(copy.services ?? {})) {
		service.label = resolve(service.label, `services.${name}.label`);
	}
	translateIntents(copy, resolve);
	let permissions = copy.permissions ?? {};
	for (let kind of Object.keys(permissions) as (keyof typeof permissions)[]) {
		let reason = permissions[kind];
		if (reason !== undefined) permissions[kind] = resolve(reason, `permissions.${kind}`);
	}
	for (let [key, tab] of Object.entries(copy.window?.navigation?.tabs ?? {})) {
		tab.label = resolve(tab.label, `window.navigation.tabs.${key}.label`);
	}
	return copy;
}

/** Resolves the labels of menu entries in place, through submenus. */
function translateItems(items: MenuItemSpec[], path: string, resolve: Resolve): void {
	for (let [index, item] of items.entries()) {
		let at = `${path}.${index}`;
		if (item.type === "link") item.label = resolve(item.label, `${at}.label`);
		if (item.type === "role" && item.label !== undefined) {
			item.label = resolve(item.label, `${at}.label`);
		}
		if (item.type === "submenu") {
			item.label = resolve(item.label, `${at}.label`);
			translateItems(item.items, `${at}.items`, resolve);
		}
	}
}

/** Resolves the Settings window's labels in place: controls, options, sections, tabs and pages. */
function translateSettings(
	entries: SettingsSpec | Record<string, SettingsSpec[string]>,
	path: string,
	resolve: Resolve,
): void {
	for (let [key, entry] of Object.entries(entries)) {
		let at = `${path}.${key}`;
		if (entry.type === "page") {
			if (entry.label !== undefined) entry.label = resolve(entry.label, `${at}.label`);
			continue;
		}
		entry.label = resolve(entry.label, `${at}.label`);
		if (entry.type === "section" || entry.type === "tab") {
			translateSettings(entry.settings, `${at}.settings`, resolve);
			continue;
		}
		if (entry.description !== undefined) {
			entry.description = resolve(entry.description, `${at}.description`);
		}
		if (entry.type === "text" && entry.placeholder !== undefined) {
			entry.placeholder = resolve(entry.placeholder, `${at}.placeholder`);
		}
		if (entry.type === "select") {
			for (let [index, option] of entry.options.entries()) {
				option.label = resolve(option.label, `${at}.options.${index}.label`);
			}
		}
	}
}

/** Resolves every intent's title, description, parameters and phrases in place. */
function translateIntents(config: AppConfig, resolve: Resolve): void {
	for (let [name, intent] of Object.entries(config.intents ?? {})) {
		let at = `intents.${name}`;
		intent.title = resolve(intent.title, `${at}.title`);
		if (intent.description !== undefined) {
			intent.description = resolve(intent.description, `${at}.description`);
		}
		for (let [key, parameter] of Object.entries(intent.parameters ?? {})) {
			parameter.title = resolve(parameter.title, `${at}.parameters.${key}.title`);
			if (parameter.description !== undefined) {
				parameter.description = resolve(
					parameter.description,
					`${at}.parameters.${key}.description`,
				);
			}
		}
		if (intent.phrases !== undefined) {
			intent.phrases = intent.phrases.map((phrase, index) =>
				resolve(phrase, `${at}.phrases.${index}`, true),
			);
		}
	}
}

/** The placeholder `AppShortcuts.strings` names the app with, in source and translation alike. */
const SHORTCUT_APP_NAME = "${applicationName}";

/**
 * The files every language adds to the app's `Contents/Resources`, by path from it. Fails when
 * two source texts that one table keys by collide with different translations.
 */
export function localeResources(build: LocalizedBuild): Result<Record<string, string>, Error> {
	let source = build.locales[0];
	if (source === undefined) return success({});
	let files: Record<string, string> = {};
	let problems: string[] = [];
	for (let { locale, config, host } of build.locales) {
		let folder = `${locale}.lproj`;
		files[`${folder}/app.json`] = `${JSON.stringify(appJson(config), null, 2)}\n`;
		files[`${folder}/DesktopHost.strings`] = stringsFile(Object.entries(host));
		let tables: Record<string, [string, string][]> = {
			"InfoPlist.strings": [
				...Object.entries(usageDescriptions(config.permissions)),
				...pairs(source.config.fileTypes, config.fileTypes, (type) => [type.name]),
			],
			"ServicesMenu.strings": pairs(
				Object.values(source.config.services ?? {}),
				Object.values(config.services ?? {}),
				(service) => [service.label],
			),
			"Localizable.strings": pairs(
				Object.values(source.config.intents ?? {}),
				Object.values(config.intents ?? {}),
				(intent) => [
					intent.title,
					intent.description,
					...Object.values(intent.parameters ?? {}).flatMap((parameter) => [
						parameter.title,
						parameter.description,
					]),
				],
			),
			"AppShortcuts.strings": pairs(
				Object.values(source.config.intents ?? {}),
				Object.values(config.intents ?? {}),
				(intent) =>
					(intent.phrases ?? []).map((phrase) =>
						phrase.replaceAll(APP_PLACEHOLDER, SHORTCUT_APP_NAME),
					),
			),
		};
		for (let [name, entries] of Object.entries(tables)) {
			if (entries.length === 0) continue;
			let table = uniqueTable(entries, `${folder}/${name}`, problems);
			files[`${folder}/${name}`] = stringsFile(table);
		}
	}
	if (problems.length > 0) {
		return failure(new Error(`The localized tables cannot be built:\n  ${problems.join("\n  ")}`));
	}
	return success(files);
}

/**
 * The files every language adds to the widget extension's `Contents/Resources`: each widget's
 * title and description, keyed by the source text the generated Swift carries.
 */
export function widgetResources(build: LocalizedBuild): Result<Record<string, string>, Error> {
	let source = build.locales[0];
	if (source === undefined) return success({});
	let files: Record<string, string> = {};
	let problems: string[] = [];
	for (let { locale, config } of build.locales) {
		let entries = pairs(
			Object.values(source.config.widgets ?? {}),
			Object.values(config.widgets ?? {}),
			(widget) => [widget.title, widget.description],
		);
		if (entries.length === 0) continue;
		let path = `${locale}.lproj/Localizable.strings`;
		files[path] = stringsFile(uniqueTable(entries, path, problems));
	}
	if (problems.length > 0) {
		return failure(new Error(`The widgets' tables cannot be built:\n  ${problems.join("\n  ")}`));
	}
	return success(files);
}

/**
 * Source text and translation side by side: `texts` reads the same strings from each
 * language's copy of an item, which `translateConfig` keeps in the source's order.
 */
function pairs<Item>(
	sources: readonly Item[] | undefined,
	translations: readonly Item[] | undefined,
	texts: (item: Item) => (string | undefined)[],
): [string, string][] {
	return (sources ?? []).flatMap((item, index) => {
		let translated = translations?.[index];
		if (translated === undefined) return [];
		let others = texts(translated);
		return texts(item).flatMap((text, position): [string, string][] => {
			let other = others[position];
			return text === undefined || other === undefined ? [] : [[text, other]];
		});
	});
}

/** `entries` as one table, noting a source text that two translations claim in `problems`. */
function uniqueTable(
	entries: [string, string][],
	path: string,
	problems: string[],
): [string, string][] {
	let table = new Map<string, string>();
	for (let [key, value] of entries) {
		let existing = table.get(key);
		if (existing !== undefined && existing !== value) {
			problems.push(
				`${path}: ${JSON.stringify(key)} reads both ${JSON.stringify(existing)} and ${JSON.stringify(value)}`,
			);
		}
		table.set(key, value);
	}
	return [...table];
}

/** A `.strings` table, one `"key" = "value";` line per entry, which `Bundle` reads as UTF-8. */
export function stringsFile(entries: Iterable<[string, string]>): string {
	let lines = [...entries].map(
		([key, value]) => `${stringsLiteral(key)} = ${stringsLiteral(value)};`,
	);
	return `${lines.join("\n")}\n`;
}

/** Characters a `.strings` literal spells with an escape. */
const STRINGS_ESCAPES: Record<string, string> = {
	"\\": "\\\\",
	'"': '\\"',
	"\n": "\\n",
	"\r": "\\r",
	"\t": "\\t",
};

/** `value` as a quoted `.strings` literal. */
function stringsLiteral(value: string): string {
	return `"${Array.from(value, (char) => STRINGS_ESCAPES[char] ?? char).join("")}"`;
}
