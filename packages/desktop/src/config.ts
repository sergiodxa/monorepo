/**
 * The app's native surface, declared once in TypeScript: name, window, commands, menus,
 * the dock and menu bar items, settings, widgets and the links and files it opens.
 * `sdxc-desktop build` writes it into the bundle for Swift; the server reads it typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";

import type { HostStrings } from "./host-text.js";
import type { SFSymbol } from "./macos/sf-symbols.data.js";
import type { Shortcut } from "./shortcut.js";

export type { HostStrings, HostText } from "./host-text.js";
export type { Shortcut, ShortcutKey, ShortcutModifiers } from "./shortcut.js";
export { parseShortcut } from "./shortcut.js";

/** Something the app does, triggered from a menu, the dock or the menu bar item. */
export interface CommandSpec {
	/** The menu title. */
	label: string;
	shortcut?: Shortcut;
	/** A path the window opens instead of sending the command to the server. */
	href?: string;
}

/** The standard items macOS already knows how to run. */
export type MenuRole =
	| "about"
	| "settings"
	| "hide"
	| "hideOthers"
	| "showAll"
	| "quit"
	| "undo"
	| "redo"
	| "cut"
	| "copy"
	| "paste"
	| "selectAll"
	| "minimize"
	| "zoom"
	| "close"
	| "toggleFullScreen"
	| "reload"
	| "back"
	| "forward"
	| "find"
	| "findNext"
	| "findPrevious"
	| "recent"
	| "mergeAllWindows"
	| "selectNextTab"
	| "selectPreviousTab"
	| "moveTabToNewWindow"
	| "toggleTabBar"
	| "showAllTabs";

/** One entry of a menu. */
export type MenuItemSpec =
	| { type: "command"; command: string }
	| { type: "link"; label: string; href: string; shortcut?: Shortcut }
	| { type: "role"; role: MenuRole; label?: string }
	| { type: "separator" }
	| { type: "submenu"; label: string; items: MenuItemSpec[] };

/** A top-level menu in the menu bar. */
export interface MenuSpec {
	label: string;
	items: MenuItemSpec[];
}

/** The icon in the menu bar, with a title, an SF Symbol, or both. */
export interface StatusItemSpec {
	title?: string;
	/** An SF Symbol name, such as `"note.text"`. */
	symbol?: SFSymbol;
	items: MenuItemSpec[];
}

/** A setting shown in the native Settings window and stored in the app's defaults. */
export type SettingSpec =
	| { type: "toggle"; label: string; default: boolean; description?: string }
	| { type: "text"; label: string; default: string; placeholder?: string; description?: string }
	| {
			type: "select";
			label: string;
			default: string;
			options: { value: string; label: string }[];
			description?: string;
	  }
	| {
			type: "number";
			label: string;
			default: number;
			min?: number;
			max?: number;
			step?: number;
			description?: string;
	  };

/**
 * One of the app's paths shown in the Settings window: a whole tab at the top of the
 * settings, else a row inside a tab or section, as tall as its content unless `height` is set.
 */
export interface SettingsPageSpec {
	type: "page";
	/** The app path the page shows, starting with `/`. */
	href: string;
	/** The tab's title; a row shows no label. */
	label?: string;
	/** The tab's SF Symbol. */
	symbol?: string;
	/** Points of height; a tab is 400 and a row fits its content when left out. */
	height?: number;
}

/** A titled group of settings inside a pane; its keys belong to the pane, not to the section. */
export interface SettingsSectionSpec {
	type: "section";
	label: string;
	settings: Record<string, SettingSpec | SettingsPageSpec>;
}

/** A tab of the Settings window, with a toolbar title and SF Symbol, and its own settings. */
export interface SettingsTabSpec {
	type: "tab";
	label: string;
	symbol?: string;
	settings: Record<string, SettingSpec | SettingsSectionSpec | SettingsPageSpec>;
}

/**
 * The Settings window: settings and sections in one pane, or tabs and page tabs, never
 * both. Keys are `key` in one pane and `tab.key` with tabs, so no key may contain a dot.
 */
export type SettingsSpec = Record<
	string,
	SettingSpec | SettingsSectionSpec | SettingsTabSpec | SettingsPageSpec
>;

/** The sizes a widget offers in the widget gallery. */
export type WidgetFamily = "small" | "medium" | "large";

/**
 * A desktop and Notification Center widget. `view` styles the built-in layout, which shows
 * {@link WidgetData} or a view tree, or names the app's own SwiftUI view from `widgets.view()`.
 */
export interface WidgetSpec {
	/** The widget's name in the gallery, and what it shows until the first `widgets.set()`. */
	title: string;
	description: string;
	families: WidgetFamily[];
	view?: WidgetStyle.Options | WidgetView;
}

/** Hidden type of the data a custom widget view decodes, read by `widgets.set()`. */
declare const WIDGET_DATA: unique symbol;

/** A widget drawn by the app's own SwiftUI view, from `widgets.view()`. */
export interface WidgetView<Data = unknown> {
	/** The Swift file, from the config's folder; it declares a `DesktopWidgetView` named after the file. */
	swift: string;
	readonly [WIDGET_DATA]?: Data;
}

/** The styles of the built-in widget layout and of the view trees it draws. */
export namespace WidgetStyle {
	/** A macOS system color, which follows the system's own light, dark and accessibility shades. */
	export type SystemColor =
		| "primary"
		| "secondary"
		| "red"
		| "orange"
		| "yellow"
		| "green"
		| "mint"
		| "teal"
		| "cyan"
		| "blue"
		| "indigo"
		| "purple"
		| "pink"
		| "brown"
		| "gray"
		| "white"
		| "black";

	/** Extended sRGB channels, nominally 0–1, with alpha 0–1. */
	export interface Rgb {
		r: number;
		g: number;
		b: number;
		alpha?: number;
	}

	/** A value that converts to sRGB, such as a `Color` from `@sdxc/color`. */
	export interface Convertible {
		toRgb(): { r: number; g: number; b: number; alpha: number };
	}

	/** One color: a system color, `#rgb`, `#rrggbb` or `#rrggbbaa`, sRGB channels or a `Color`. */
	export type Paint = SystemColor | `#${string}` | Rgb | Convertible;

	/** A color, or one per appearance. */
	export type Color = Paint | { light: Paint; dark: Paint };

	/** A widget's background: a color, a top-to-bottom gradient, or a key of `images`. */
	export type Background = Color | { gradient: Color[] } | { image: string };

	/** The built-in layout's styles. */
	export interface Options {
		/** An SF Symbol beside the title. */
		symbol?: string;
		/** The accent of the symbol and the figure, and what macOS keeps in its tinted widget style. */
		tint?: Color;
		background?: Background;
		/** PNG or JPEG files, from the config's folder, that backgrounds and view trees name by key. */
		images?: Record<string, string>;
	}
}

/** What a widget shows. Every field is optional; the widget lays out what it is given. */
export interface WidgetData {
	title?: string;
	subtitle?: string;
	/** A large figure, such as a count. */
	value?: string;
	caption?: string;
	rows?: { title: string; detail?: string }[];
	/** The path the app opens when the widget is clicked. */
	href?: string;
}

/** A document type the app opens from Finder. */
export interface FileTypeSpec {
	name: string;
	extensions: string[];
	role?: "editor" | "viewer";
}

/** What a service exchanges with the app that invokes it. */
export type ServiceDataType = "text" | "url" | "files";

/**
 * An entry in the Services menu of every app, run on that app's selection. It arrives as
 * a `service` event; with `returnTypes`, the server's reply replaces the selection.
 */
export interface ServiceSpec {
	/** The title in the Services menu, such as `"New Note From Selection"`. */
	label: string;
	/** What the selection must hold for the service to be offered. */
	sendTypes: ServiceDataType[];
	returnTypes?: "text"[];
}

/** The value an intent parameter takes; `date` reaches the server as an ISO 8601 string. */
export type IntentParameterType = "string" | "number" | "integer" | "boolean" | "date";

/** An input Shortcuts and Siri ask for before running an intent. */
export interface IntentParameterSpec {
	title: string;
	type: IntentParameterType;
	description?: string;
	/** Lets the intent run without it; the server then reads `null`. */
	optional?: boolean;
}

/**
 * An action in Shortcuts, Siri and Spotlight. Running it emits an `intent` event and its
 * result is the text the server replies with.
 */
export interface IntentSpec {
	title: string;
	description?: string;
	parameters?: Record<string, IntentParameterSpec>;
	/** Brings the app to the front when the intent runs. */
	opensApp?: boolean;
	/**
	 * What to say to Siri or type in Spotlight to run it, each naming the app as `{app}`,
	 * such as `"Add a note in {app}"`. Intents with phrases become App Shortcuts, ten at most.
	 */
	phrases?: string[];
	/** The SF Symbol on the App Shortcut's tile. */
	symbol?: SFSymbol;
}

/**
 * How a window's title bar looks. `hiddenInset` runs the page under a transparent title
 * bar with the traffic lights kept; `hidden` also drops the title text. Either leaves
 * moving the window to the page's drag regions (`data-mac-drag`).
 */
export type TitleBarStyle = "default" | "hiddenInset" | "hidden";

/**
 * The translucent material behind the page. The page shows it only where its own
 * background is transparent.
 */
export type Vibrancy = "sidebar" | "window" | "under-window" | "hud";

/**
 * Whether windows open as tabs: `preferred` always tabs them, `disallowed` never does,
 * and `automatic` follows the "Prefer tabs" choice in System Settings.
 */
export type WindowTabbing = "automatic" | "preferred" | "disallowed";

/** The main window's first size and limits, and the look of every window. */
export interface WindowSpec {
	width?: number;
	height?: number;
	minWidth?: number;
	minHeight?: number;
	/** Applies to every window; `windows.open` can pick another one. */
	titleBar?: TitleBarStyle;
	/** Applies to every window; `windows.open` can pick another one. */
	vibrancy?: Vibrancy;
	/** Every window shares one tab group, so any two can be merged into tabs. */
	tabbing?: WindowTabbing;
	/**
	 * What the tab bar's "+" opens as a new tab: a path starting with `/`, or a command id.
	 * @default "/"
	 */
	newTab?: string;
	/**
	 * Reopens the windows and tabs that were open at quit, each on the page and frame it had.
	 * @default false
	 */
	restore?: boolean;
	/**
	 * Native sections around the pages: a sidebar or toolbar tabs, one web view per tab with
	 * its own history, and path rules that send links to a sheet, a tab or the Settings window.
	 */
	navigation?: NavigationSpec;
}

/**
 * Where a path opens: `push` and `replace` navigate the current tab (or sheet), `sheet` opens
 * it in a sheet on the window, `tab:<key>` selects that tab and navigates it, `settings` opens
 * the Settings window on the page with that `href`, and `window` opens a new window.
 */
export type NavigationTarget =
	| "push"
	| "replace"
	| "sheet"
	| "settings"
	| "window"
	| `tab:${string}`;

/** One section of the window, shown in the sidebar or as a toolbar tab. */
export interface NavigationTabSpec {
	label: string;
	symbol: SFSymbol;
	/** The page the tab opens on the first time it is selected. */
	href: string;
}

/**
 * A rule for the paths `match` names, in the pathname syntax of `remix/route-pattern`:
 * `:name` is one segment, `*` any rest, and `(…)` an optional part.
 */
export interface NavigationRule {
	match: string;
	open: NavigationTarget;
	/** A sheet's content width in points; give it with `height`. */
	width?: number;
	/** A sheet's content height in points; give it with `width`. */
	height?: number;
}

/** The window's native sections and where each path opens. */
export interface NavigationSpec {
	/**
	 * `sidebar` lists the tabs in a source list; `tabs` shows them in the toolbar and turns
	 * window tabbing off, so a window never shows two rows of tabs.
	 * @default "sidebar"
	 */
	style?: "sidebar" | "tabs";
	/**
	 * How long a background tab sits idle before its web view is freed; it reloads with its
	 * history the next time it is selected. `false` keeps every loaded tab.
	 * @default "10 minutes"
	 */
	unloadAfter?: DurationInput | false;
	/** The sections in order, by the key `tab:<key>` and the navigation module name them with. */
	tabs: Record<string, NavigationTabSpec>;
	/** Checked in order, the first match wins; a path none matches is `push`. */
	paths?: NavigationRule[];
}

/** The loopback HTTP server every page window browses. */
export interface ServerSpec {
	/**
	 * The port to try first, from 1024 to 65535. Without one, the port is derived from the
	 * bundle identifier; a taken port falls back to another, which gives the pages a new origin.
	 */
	port?: number;
	/**
	 * Sends the server view's `fetch()` to other origins through URLSession, free of CORS.
	 * @default true
	 */
	nativeFetch?: boolean;
	/**
	 * Carries `AsyncLocalStorage` stores across every `await` of the WebKit server bundle,
	 * at about 0.1 µs per `await`; off, a store holds only during synchronous code.
	 * @default true
	 */
	asyncContext?: boolean;
}

/** The engine that runs the router: a hidden WebKit view, or a bundled Bun process. */
export type Runtime = "webkit" | "bun";

/** Everything about the app that macOS needs before the server runs. */
export interface AppConfig {
	name: string;
	identifier: string;
	version?: string;
	/** A square PNG, 1024px or larger, relative to the config file. */
	icon?: string;
	window?: WindowSpec;
	server?: ServerSpec;
	/**
	 * Where the router runs: `webkit`, a hidden web view with web APIs only, or `bun`, a Bun
	 * executable inside the bundle with Node and Bun APIs, which adds about 60 MB per architecture.
	 *
	 * @default "webkit"
	 */
	runtime?: Runtime;
	commands?: Record<string, CommandSpec>;
	/** Menus added between the app menu and the Window menu, in order. */
	menus?: MenuSpec[];
	dockMenu?: MenuItemSpec[];
	/**
	 * Right-click menus by name. An element with `data-mac-context-menu="<name>"` (or
	 * inside one) shows that menu in place of WebKit's, and `menu.popup(name, { x, y })` opens it from code.
	 */
	contextMenus?: Record<string, MenuItemSpec[]>;
	statusItem?: StatusItemSpec;
	settings?: SettingsSpec;
	widgets?: Record<string, WidgetSpec>;
	/** URL schemes the app opens, such as `"notes"` for `notes://…`. */
	urlSchemes?: string[];
	fileTypes?: FileTypeSpec[];
	/** Entries this app adds to every app's Services menu, by name. */
	services?: Record<string, ServiceSpec>;
	/** Shortcuts and Siri actions, by name, such as `"add-note"`. */
	intents?: Record<string, IntentSpec>;
	/**
	 * `NSUserActivity` types `handoff.createActivity()` may use, such as `"com.example.notes.note"`,
	 * written to `NSUserActivityTypes` so Handoff and search can continue them.
	 */
	activities?: string[];
	/** A JSON feed `updates.check()` reads, served over HTTPS. */
	updateFeed?: string;
	/** The line Finder and the About panel show, such as `"© 2026 Example Inc."`. */
	copyright?: string;
	/** An App Store category such as `"public.app-category.productivity"`. */
	category?: string;
	/** Runs the app with no Dock icon and no app menu, as a menu bar utility. */
	menuBarOnly?: boolean;
	/**
	 * The protected resources the app uses, each with the reason macOS shows when it asks.
	 * A resource left out stays unreachable: pages are refused it and its modules fail.
	 */
	permissions?: PermissionsSpec;
	/**
	 * Runs the app in the App Sandbox, as `build --app-store` always does, so a direct
	 * build can be tried with the same restrictions the App Store applies.
	 */
	sandbox?: boolean;
	/**
	 * App ID services the app uses. Each needs a provisioning profile (`build --profile`)
	 * for an App ID with the service enabled, and compiles its module into the host.
	 */
	capabilities?: Capability[];
	/**
	 * Keychain access groups the app shares items through, such as `"com.example.shared"`,
	 * each signed as `<team>.<name>` and used by `keychain.createStorage({ group })`. Needs a
	 * provisioning profile granting them; without one they stay out of the signature.
	 */
	keychainGroups?: string[];
	/** The app's own Swift, compiled into the host beside its modules. */
	native?: NativeSpec;
	/**
	 * The languages the app ships, from `localize()`. With it, every text above macOS shows
	 * is a message key, and the build writes each language's labels into the bundle.
	 */
	localization?: LocalizationSpec;
}

/** MessageFormat 2 messages by key, nested the way an app's locale files hold them. */
export interface MessageTree {
	readonly [key: string]: string | MessageTree;
}

/** The dotted path to every message in `Messages`, such as `"commands.new-note"`. */
export type MessageKey<Messages> = string extends keyof Messages
	? string
	: {
			[Key in keyof Messages & string]: Messages[Key] extends string
				? Key
				: `${Key}.${MessageKey<Messages[Key]>}`;
		}[keyof Messages & string];

/** The languages an app ships and their messages, as the build reads them. */
export interface LocalizationSpec {
	/** The language every other one translates, which macOS falls back to. */
	source: string;
	/** Each language's messages, by its language tag. */
	messages: Record<string, MessageTree>;
	/** The host's own text for languages this package does not translate, by language tag. */
	host?: Record<string, HostStrings>;
}

/** {@link LocalizationSpec} with `t`, which names a message as a label in the config. */
export interface Localization<Messages> extends LocalizationSpec {
	/**
	 * The label `key` names, typed by the source language's messages. The build resolves it in
	 * every language and fails when one lacks it or needs a value other than `$app`.
	 */
	t: (key: MessageKey<Messages>) => string;
}

/** What {@link localize} takes besides the messages. */
export interface LocalizeOptions {
	/** The host's own text for languages this package does not translate, by language tag. */
	host?: Record<string, HostStrings>;
}

/**
 * The app's languages for `defineApp({ localization })`, `source` first. Write each label
 * as `t(key)`: macOS then shows menus, Settings, widgets, intents, Services and permission
 * prompts in the system language. A message may read the app's name as `{$app}`.
 *
 * @example const labels = localize("en", { en, es }); labels.t("commands.new-note");
 */
export function localize<const Source extends string, Messages extends Record<Source, MessageTree>>(
	source: Source,
	messages: Messages,
	options: LocalizeOptions = {},
): Localization<Messages[Source]> {
	return {
		source,
		messages,
		...(options.host === undefined ? {} : { host: options.host }),
		t: (key) => key,
	};
}

/** An App ID service: `musickit` for `music`, `shazamkit` for `shazam`, `weatherkit` for `weather`. */
export type Capability = "musickit" | "shazamkit" | "weatherkit";

/** The app's own Swift. */
export interface NativeSpec {
	/**
	 * Swift files relative to the config file, such as `"native/Tempo.swift"`. Every
	 * class in them adopting `NativeModule` joins the host's modules, `call()`-able by name.
	 */
	sources: string[];
}

/** A reason per protected resource, shown in the system prompt, such as `"Attach photos to notes."`. */
export interface PermissionsSpec {
	/** Lets pages call `getUserMedia({ video })`. */
	camera?: string;
	/** Lets pages call `getUserMedia({ audio })`. */
	microphone?: string;
	location?: string;
	contacts?: string;
	calendars?: string;
	reminders?: string;
	photos?: string;
	bluetooth?: string;
	speechRecognition?: string;
	/** Lets the `music` module read the music library and play the catalog. */
	appleMusic?: string;
}

/** The builders a list of menu entries is written with. */
export type MenuItemBuilders = typeof itemBuilders;

/** A menu's entries, written with the builders the callback is handed. */
export type MenuItems = (item: MenuItemBuilders) => MenuItemSpec[];

/** The menu bar item as {@link defineApp} takes it, its entries written with builders. */
export interface StatusItemDefinition extends Omit<StatusItemSpec, "items"> {
	items: MenuItems;
}

/** What {@link defineApp} takes: the config, with every menu list written through builders. */
export interface AppDefinition extends Omit<AppConfig, "dockMenu" | "contextMenus" | "statusItem"> {
	dockMenu?: MenuItems;
	contextMenus?: Record<string, MenuItems>;
	statusItem?: StatusItemDefinition;
}

/** What {@link defineApp} hands its callback. */
export interface AppHelpers {
	/** A top-level menu titled `label`, with entries from `items`. */
	menu: (label: string, items: MenuItems) => MenuSpec;
}

/**
 * The app's declaration, as an object or a callback handed `menu`, answered as plain
 * config the build writes for Swift. `settings` takes the catalog `settings.define()` answers.
 *
 * @example export default defineApp(({ menu }) => ({ name: "Notes", identifier: "com.example.notes", menus: [menu("Notes", (item) => [item.command("new-note")])] }));
 * @example export default defineApp({ name: "Notes", identifier: "com.example.notes", settings: settingset });
 */
export function defineApp(
	definition: AppDefinition | ((helpers: AppHelpers) => AppDefinition),
): AppConfig {
	let { dockMenu, contextMenus, statusItem, ...config } =
		typeof definition === "function" ? definition({ menu }) : definition;
	let app: AppConfig = { ...config };
	if (dockMenu !== undefined) app.dockMenu = dockMenu(itemBuilders);
	if (contextMenus !== undefined) {
		app.contextMenus = Object.fromEntries(
			Object.entries(contextMenus).map(([name, items]) => [name, items(itemBuilders)]),
		);
	}
	if (statusItem !== undefined)
		app.statusItem = { ...statusItem, items: statusItem.items(itemBuilders) };
	return app;
}

/** A top-level menu titled `label`, its entries written with the item builders. */
function menu(label: string, items: MenuItems): MenuSpec {
	return { label, items: items(itemBuilders) };
}

/** Builders for menu entries, so a menu reads as a list of what it does. */
const itemBuilders = {
	/** Runs `command`, one of the app's declared commands. */
	command(command: string): MenuItemSpec {
		return { type: "command", command };
	},
	/** Opens `href` in the window. */
	link(label: string, href: string, shortcut?: Shortcut): MenuItemSpec {
		return shortcut === undefined
			? { type: "link", label, href }
			: { type: "link", label, href, shortcut };
	},
	/** One of the items macOS runs itself, titled for the app unless `label` is given. */
	role(role: MenuRole, label?: string): MenuItemSpec {
		return label === undefined ? { type: "role", role } : { type: "role", role, label };
	},
	separator(): MenuItemSpec {
		return { type: "separator" };
	},
	/** A nested menu titled `label`, its entries written with the same builders. */
	submenu(label: string, items: MenuItems): MenuItemSpec {
		return { type: "submenu", label, items: items(itemBuilders) };
	},
};
