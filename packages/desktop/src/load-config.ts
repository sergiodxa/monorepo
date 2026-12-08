/**
 * Reads an app's `defineApp()` module for `sdxc-desktop build --config`. The module runs
 * in its own `bun` process, which prints its default export as JSON, so a config may
 * import anything Bun resolves; the JSON is then checked against the `AppConfig` shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

import type { AnyCommandContext } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import * as s from "@remix-run/data-schema";
import { lazy } from "@remix-run/data-schema/lazy";
import { ExecError } from "@sdxc/cli";
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type {
	AppConfig,
	HostStrings,
	MenuItemSpec,
	MessageTree,
	NavigationSpec,
	Shortcut,
	WidgetStyle,
	WidgetView,
} from "./config.js";
import type { SFSymbol } from "./macos/sf-symbols.data.js";

import { parseShortcut } from "./shortcut.js";

/** Options every object schema shares: keys a newer `AppConfig` adds reach `app.json` intact. */
const OPEN = { unknownKeys: "passthrough" } as const;

/**
 * A command or menu shortcut, in any modifier order or alias a config written in JavaScript
 * may use, written to `app.json` in its one ⌃⌥⇧⌘ spelling.
 */
const SHORTCUT: s.Schema<unknown, Shortcut> = s.createSchema(function validate(value, context) {
	let shortcut = typeof value === "string" ? parseShortcut(value) : null;
	if (shortcut) return { value: shortcut };
	return s.fail(
		`Expected a shortcut such as "shift+cmd+s" with a known key; got ${JSON.stringify(value)}`,
		context.path,
	);
});

/** A menu entry, recursive through submenus. */
const MENU_ITEM: s.Schema<unknown, MenuItemSpec> = lazy(() =>
	s.variant("type", {
		command: s.object({ type: s.literal("command"), command: s.string() }, OPEN),
		link: s.object(
			{
				type: s.literal("link"),
				label: s.string(),
				href: s.string(),
				shortcut: s.optional(SHORTCUT),
			},
			OPEN,
		),
		role: s.object(
			{
				type: s.literal("role"),
				role: s.enum_([
					"about",
					"settings",
					"hide",
					"hideOthers",
					"showAll",
					"quit",
					"undo",
					"redo",
					"cut",
					"copy",
					"paste",
					"selectAll",
					"minimize",
					"zoom",
					"close",
					"toggleFullScreen",
					"reload",
					"back",
					"forward",
					"find",
					"findNext",
					"findPrevious",
					"recent",
					"mergeAllWindows",
					"selectNextTab",
					"selectPreviousTab",
					"moveTabToNewWindow",
					"toggleTabBar",
					"showAllTabs",
				]),
				label: s.optional(s.string()),
			},
			OPEN,
		),
		separator: s.object({ type: s.literal("separator") }, OPEN),
		submenu: s.object(
			{ type: s.literal("submenu"), label: s.string(), items: s.array(MENU_ITEM) },
			OPEN,
		),
	}),
);

/** The settings' controls, by kind; each default matches its control's value. */
const SETTING_KINDS = {
	toggle: s.object(
		{
			type: s.literal("toggle"),
			label: s.string(),
			default: s.boolean(),
			description: s.optional(s.string()),
		},
		OPEN,
	),
	text: s.object(
		{
			type: s.literal("text"),
			label: s.string(),
			default: s.string(),
			placeholder: s.optional(s.string()),
			description: s.optional(s.string()),
		},
		OPEN,
	),
	select: s.object(
		{
			type: s.literal("select"),
			label: s.string(),
			default: s.string(),
			options: s.array(s.object({ value: s.string(), label: s.string() })),
			description: s.optional(s.string()),
		},
		OPEN,
	),
	number: s.object(
		{
			type: s.literal("number"),
			label: s.string(),
			default: s.number(),
			min: s.optional(s.number()),
			max: s.optional(s.number()),
			step: s.optional(s.number()),
			description: s.optional(s.string()),
		},
		OPEN,
	),
};

/** One of the app's paths shown as a Settings tab or row. */
const SETTINGS_PAGE = s.object(
	{
		type: s.literal("page"),
		href: s.string().refine((href) => href.startsWith("/"), "Expected an app path starting with /"),
		label: s.optional(s.string()),
		symbol: s.optional(s.string()),
		height: s.optional(s.number()),
	},
	OPEN,
);

/** A titled group of settings and page rows inside a pane. */
const SETTINGS_SECTION = s.object(
	{
		type: s.literal("section"),
		label: s.string(),
		settings: s.record(s.string(), s.variant("type", { ...SETTING_KINDS, page: SETTINGS_PAGE })),
	},
	OPEN,
);

/** A tab of the Settings window: settings, sections and page rows. */
const SETTINGS_TAB = s.object(
	{
		type: s.literal("tab"),
		label: s.string(),
		symbol: s.optional(s.string()),
		settings: s.record(
			s.string(),
			s.variant("type", { ...SETTING_KINDS, section: SETTINGS_SECTION, page: SETTINGS_PAGE }),
		),
	},
	OPEN,
);

/** The Settings window's entries; {@link settingsProblem} checks how they combine. */
const SETTINGS = s.record(
	s.string(),
	s.variant("type", {
		...SETTING_KINDS,
		section: SETTINGS_SECTION,
		tab: SETTINGS_TAB,
		page: SETTINGS_PAGE,
	}),
);

/** A Services menu entry. */
const SERVICE = s.object(
	{
		label: s.string(),
		sendTypes: s.array(s.enum_(["text", "url", "files"])),
		returnTypes: s.optional(s.array(s.literal("text"))),
	},
	OPEN,
);

/**
 * An SF Symbol name. The config's types hold it to the catalog macOS 14 ships, so the JSON
 * check takes any string.
 */
const SF_SYMBOL = s.string() as s.Schema<unknown, SFSymbol>;

/** A Shortcuts and Siri action and the parameters it asks for. */
const INTENT = s.object(
	{
		title: s.string(),
		description: s.optional(s.string()),
		parameters: s.optional(
			s.record(
				s.string(),
				s.object(
					{
						title: s.string(),
						type: s.enum_(["string", "number", "integer", "boolean", "date"]),
						description: s.optional(s.string()),
						optional: s.optional(s.boolean()),
					},
					OPEN,
				),
			),
		),
		opensApp: s.optional(s.boolean()),
		phrases: s.optional(s.array(s.string())),
		symbol: s.optional(SF_SYMBOL),
	},
	OPEN,
);

/** A Swift file of the app's own, by its path relative to the config file. */
const SWIFT_SOURCE = s
	.string()
	.refine((path) => path.endsWith(".swift"), "Expected a path to a .swift file");

/**
 * A widget's `view`: the Swift file of its own view, or the built-in layout's styles, whose
 * colors and images the widget build checks with the files at hand.
 */
const WIDGET_VIEW = s.union([
	s.object({ swift: s.string() }, OPEN),
	s.object(
		{
			symbol: s.optional(s.string()),
			tint: s.optional(s.any()),
			background: s.optional(s.any()),
			images: s.optional(s.record(s.string(), s.string())),
		},
		OPEN,
	),
]) as s.Schema<unknown, WidgetStyle.Options | WidgetView>;

/**
 * The window's native sections and path rules; {@link navigationProblem} checks that each
 * rule's pattern compiles and names a tab or settings page that exists.
 */
const NAVIGATION = s.object(
	{
		style: s.optional(s.enum_(["sidebar", "tabs"])),
		unloadAfter: s.optional(s.union([s.literal(false), s.number(), s.string()])),
		tabs: s.record(
			s.string(),
			s.object({ label: s.string(), symbol: s.string(), href: s.string() }, OPEN),
		),
		paths: s.optional(
			s.array(
				s.object(
					{
						match: s.string(),
						open: s.string(),
						width: s.optional(s.number()),
						height: s.optional(s.number()),
					},
					OPEN,
				),
			),
		),
	},
	OPEN,
) as s.Schema<unknown, NavigationSpec>;

/** A language's messages, nested by key; the build formats each one it needs. */
const MESSAGE_TREE: s.Schema<unknown, MessageTree> = lazy(() =>
	s.record(s.string(), s.union([s.string(), MESSAGE_TREE])),
);

/** The languages `localize()` declares; the build checks every key a label names. */
const LOCALIZATION = s.object(
	{
		source: s.string(),
		messages: s.record(s.string(), MESSAGE_TREE),
		host: s.optional(
			s.record(s.string(), s.record(s.string(), s.string()) as s.Schema<unknown, HostStrings>),
		),
	},
	OPEN,
);

/** The whole `AppConfig` shape, as `defineApp()` types it. */
export const APP_CONFIG: s.Schema<unknown, AppConfig> = s.object(
	{
		name: s.string(),
		identifier: s.string(),
		version: s.optional(s.string()),
		icon: s.optional(s.string()),
		window: s.optional(
			s.object(
				{
					width: s.optional(s.number()),
					height: s.optional(s.number()),
					minWidth: s.optional(s.number()),
					minHeight: s.optional(s.number()),
					titleBar: s.optional(s.enum_(["default", "hiddenInset", "hidden"])),
					vibrancy: s.optional(s.enum_(["sidebar", "window", "under-window", "hud"])),
					tabbing: s.optional(s.enum_(["automatic", "preferred", "disallowed"])),
					newTab: s.optional(s.string()),
					restore: s.optional(s.boolean()),
					navigation: s.optional(NAVIGATION),
				},
				OPEN,
			),
		),
		server: s.optional(
			s.object(
				{
					port: s.optional(
						s
							.number()
							.refine(
								(port) => Number.isInteger(port) && port >= 1024 && port <= 65535,
								"Expected a whole port number from 1024 to 65535",
							),
					),
					nativeFetch: s.optional(s.boolean()),
					asyncContext: s.optional(s.boolean()),
				},
				OPEN,
			),
		),
		runtime: s.optional(s.enum_(["webkit", "bun"])),
		commands: s.optional(
			s.record(
				s.string(),
				s.object(
					{
						label: s.string(),
						shortcut: s.optional(SHORTCUT),
						href: s.optional(s.string()),
					},
					OPEN,
				),
			),
		),
		menus: s.optional(s.array(s.object({ label: s.string(), items: s.array(MENU_ITEM) }, OPEN))),
		dockMenu: s.optional(s.array(MENU_ITEM)),
		contextMenus: s.optional(s.record(s.string(), s.array(MENU_ITEM))),
		statusItem: s.optional(
			s.object(
				{
					title: s.optional(s.string()),
					symbol: s.optional(SF_SYMBOL),
					items: s.array(MENU_ITEM),
				},
				OPEN,
			),
		),
		settings: s.optional(SETTINGS),
		widgets: s.optional(
			s.record(
				s.string(),
				s.object(
					{
						title: s.string(),
						description: s.string(),
						families: s.array(s.enum_(["small", "medium", "large"])),
						view: s.optional(WIDGET_VIEW),
					},
					OPEN,
				),
			),
		),
		urlSchemes: s.optional(s.array(s.string())),
		fileTypes: s.optional(
			s.array(
				s.object(
					{
						name: s.string(),
						extensions: s.array(s.string()),
						role: s.optional(s.enum_(["editor", "viewer"])),
					},
					OPEN,
				),
			),
		),
		services: s.optional(s.record(s.string(), SERVICE)),
		intents: s.optional(s.record(s.string(), INTENT)),
		activities: s.optional(s.array(s.string())),
		updateFeed: s.optional(s.string()),
		copyright: s.optional(s.string()),
		category: s.optional(s.string()),
		menuBarOnly: s.optional(s.boolean()),
		permissions: s.optional(
			s.object(
				{
					camera: s.optional(s.string()),
					microphone: s.optional(s.string()),
					location: s.optional(s.string()),
					contacts: s.optional(s.string()),
					calendars: s.optional(s.string()),
					reminders: s.optional(s.string()),
					photos: s.optional(s.string()),
					bluetooth: s.optional(s.string()),
					speechRecognition: s.optional(s.string()),
					appleMusic: s.optional(s.string()),
				},
				OPEN,
			),
		),
		sandbox: s.optional(s.boolean()),
		capabilities: s.optional(s.array(s.enum_(["musickit", "shazamkit", "weatherkit"]))),
		keychainGroups: s.optional(s.array(s.string())),
		native: s.optional(s.object({ sources: s.array(SWIFT_SOURCE) }, OPEN)),
		localization: s.optional(LOCALIZATION),
	},
	OPEN,
);

/** Why a config could not be used, with every problem found in it. */
export class ConfigError extends Error {
	override name = "ConfigError";

	/** `true` when the module ran but its default export is not an `AppConfig`. */
	invalid: boolean;

	/**
	 * @param message - What went wrong, naming the file
	 * @param invalid - Whether the module's export was read and rejected
	 */
	constructor(message: string, invalid: boolean) {
		super(message);
		this.invalid = invalid;
	}
}

/**
 * The app declaration `file` default-exports, run with `bun` from the file's folder.
 * Fails with `invalid: false` when the module cannot run or prints no JSON, and with
 * `invalid: true`, listing each issue by its path, when the export is not an `AppConfig`.
 */
export async function loadConfig(
	ctx: AnyCommandContext,
	file: string,
): Promise<Result<AppConfig, ConfigError>> {
	let script = [
		`let module = await import(${JSON.stringify(pathToFileURL(file).href)});`,
		"process.stdout.write(JSON.stringify(module.default ?? null));",
	].join("\n");
	let ran = await ctx.exec(["bun", "-e", script], { cwd: dirname(file), stdio: "collect" });
	if (isFailure(ran)) {
		let detail = ran.error instanceof ExecError ? ran.error.stderr.trim() : "";
		return failure(
			new ConfigError(`Cannot run ${file}: ${detail === "" ? ran.error.message : detail}`, false),
		);
	}
	let parsed = wrap((): unknown => JSON.parse(ran.data.stdout));
	if (isFailure(parsed)) {
		return failure(new ConfigError(`${file} printed no JSON: ${parsed.error.message}`, false));
	}
	let checked = s.parseSafe(APP_CONFIG, parsed.data);
	if (!checked.success) {
		let issues = checked.issues.map((issue) => `  ${pathOf(issue.path)}: ${issue.message}`);
		return failure(
			new ConfigError(`${file} does not default-export an app config:\n${issues.join("\n")}`, true),
		);
	}
	return success(checked.value);
}

/** An issue's location as `menus.0.items.1.label`, or `(root)` for the export itself. */
function pathOf(path: ReadonlyArray<PropertyKey | { key: PropertyKey }> | undefined): string {
	if (path === undefined || path.length === 0) return "(root)";
	return path
		.map((segment) => String(typeof segment === "object" ? segment.key : segment))
		.join(".");
}

/** A settings entry as `settingsProblem` reads it: its kind, and a tab's or section's entries. */
interface LayoutEntry {
	type: string;
	settings?: Record<string, LayoutEntry>;
}

/**
 * Why the config's settings cannot be laid out, or `null`: one pane holds settings and
 * sections, tabs hold the rest, no key has a dot, and keys are unique within a pane.
 */
export function settingsProblem(config: AppConfig): string | null {
	let entries: [string, LayoutEntry][] = Object.entries(config.settings ?? {});
	let tabbed = entries.filter(([, entry]) => entry.type === "tab" || entry.type === "page");
	if (tabbed.length > 0 && tabbed.length < entries.length) {
		return "settings holds tabs and pages, or settings and sections, never both";
	}
	if (tabbed.length === 0) return paneProblem("settings", entries);
	for (let [name, entry] of tabbed) {
		if (name.includes(".")) return `settings.${name} names a tab with a dot`;
		let problem = paneProblem(`settings.${name}`, Object.entries(entry.settings ?? {}));
		if (problem !== null) return problem;
	}
	return null;
}

/** Why one pane's keys clash or hold a dot, counting its sections' keys as its own. */
function paneProblem(path: string, entries: [string, LayoutEntry][]): string | null {
	let seen = new Set<string>();
	for (let [key, entry] of entries) {
		let nested: [string, LayoutEntry][] =
			entry.type === "section" ? Object.entries(entry.settings ?? {}) : [[key, entry]];
		for (let [name, item] of nested) {
			if (name.includes(".")) return `${path}.${name} has a dot, which keys may not hold`;
			if (item.type === "page") continue;
			if (seen.has(name)) return `${path} declares ${name} twice`;
			seen.add(name);
		}
	}
	return null;
}
