/**
 * The app's native surface, declared once in TypeScript: name, window, commands, menus,
 * the dock and menu bar items, settings, widgets and the links and files it opens.
 * `sdxc-desktop build` writes it into the bundle for Swift; the server reads it typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A keyboard shortcut such as `"cmd+n"`, `"cmd+shift+s"` or `"cmd+,"`. */
export type Shortcut = string;

/** Something the app does, triggered from a menu, the dock or the menu bar item. */
export interface CommandSpec {
	/** The menu title. */
	label: string;
	shortcut?: Shortcut;
	/** A path the window opens instead of sending the command to the server. */
	href?: string;
	/**
	 * Registers `shortcut` system-wide at launch, so it runs the command while another app
	 * is in front; the event's `source` is `"global-shortcut"`.
	 */
	global?: boolean;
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
	symbol?: string;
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

/** The value a setting holds, by its declaration. */
export type SettingValue<Spec extends SettingSpec> = Spec extends { type: "toggle" }
	? boolean
	: Spec extends { type: "number" }
		? number
		: string;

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
	symbol?: string;
}

/**
 * How a window's title bar looks. `hiddenInset` runs the page under a transparent title
 * bar with the traffic lights kept; `hidden` also drops the title text. Either leaves
 * moving the window to the page's drag regions (`data-desktop-drag`).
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
	 * Right-click menus by name. An element with `data-desktop-context-menu="<name>"` (or
	 * inside one) shows that menu in place of WebKit's, and `menu.popup(name, { x, y })` opens it from code.
	 */
	contextMenus?: Record<string, MenuItemSpec[]>;
	statusItem?: StatusItemSpec;
	settings?: Record<string, SettingSpec>;
	widgets?: Record<string, WidgetSpec>;
	/** URL schemes the app opens, such as `"notes"` for `notes://…`. */
	urlSchemes?: string[];
	fileTypes?: FileTypeSpec[];
	/** Entries this app adds to every app's Services menu, by name. */
	services?: Record<string, ServiceSpec>;
	/** Shortcuts and Siri actions, by name, such as `"add-note"`. */
	intents?: Record<string, IntentSpec>;
	/**
	 * `NSUserActivity` types `activity.set()` may use, such as `"com.example.notes.note"`,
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

/** The builders the settings are written with, typed by kind so each default matches its control. */
export type SettingBuilders = typeof settingBuilders;

/** The menu bar item as {@link defineApp} takes it, its entries written with builders. */
export interface StatusItemDefinition extends Omit<StatusItemSpec, "items"> {
	items: MenuItems;
}

/** What {@link defineApp} takes: the config, with every menu list and the settings written through builders. */
export interface AppDefinition<Settings extends Record<string, SettingSpec>> extends Omit<
	AppConfig,
	"dockMenu" | "contextMenus" | "statusItem" | "settings"
> {
	dockMenu?: MenuItems;
	contextMenus?: Record<string, MenuItems>;
	statusItem?: StatusItemDefinition;
	settings?: (setting: SettingBuilders) => Settings;
}

/** What {@link defineApp} hands its callback. */
export interface AppHelpers {
	/** A top-level menu titled `label`, with entries from `items`. */
	menu: (label: string, items: MenuItems) => MenuSpec;
}

/** The config {@link defineApp} answers: plain data for the build, with the settings' literal types. */
export type DefinedApp<Settings extends Record<string, SettingSpec>> = Omit<
	AppConfig,
	"settings"
> & {
	settings: Settings;
};

/**
 * The app's declaration, as an object or a callback handed `menu`, answered as plain
 * config the build writes for Swift. The settings keep their literal types, so the server's
 * `typedSettings<typeof app>()` checks keys and values against them.
 *
 * @example export default defineApp(({ menu }) => ({ name: "Notes", identifier: "com.example.notes", menus: [menu("Notes", (item) => [item.command("new-note")])] }));
 * @example settings: (setting) => ({ badge: setting.toggle({ label: "Show the count", default: true }) })
 */
export function defineApp<
	Settings extends Record<string, SettingSpec> = Record<never, SettingSpec>,
>(
	definition: AppDefinition<Settings> | ((helpers: AppHelpers) => AppDefinition<Settings>),
): DefinedApp<Settings> {
	let { dockMenu, contextMenus, statusItem, settings, ...config } =
		typeof definition === "function" ? definition({ menu }) : definition;
	let app: DefinedApp<Settings> = {
		...config,
		settings: settings?.(settingBuilders) ?? ({} as Settings),
	};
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

/** Builders for settings, each returning its declaration with the kind's literal type. */
const settingBuilders = {
	toggle(options: Omit<Extract<SettingSpec, { type: "toggle" }>, "type">) {
		return { type: "toggle", ...options } as const;
	},
	text(options: Omit<Extract<SettingSpec, { type: "text" }>, "type">) {
		return { type: "text", ...options } as const;
	},
	select(options: Omit<Extract<SettingSpec, { type: "select" }>, "type">) {
		return { type: "select", ...options } as const;
	},
	number(options: Omit<Extract<SettingSpec, { type: "number" }>, "type">) {
		return { type: "number", ...options } as const;
	},
};
