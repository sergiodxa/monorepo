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
	| "forward";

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

/** A desktop and Notification Center widget, filled by the server with {@link WidgetData}. */
export interface WidgetSpec {
	/** The name in the widget gallery. */
	name: string;
	description: string;
	families: WidgetFamily[];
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

/** The main window's first size and limits. */
export interface WindowSpec {
	width?: number;
	height?: number;
	minWidth?: number;
	minHeight?: number;
}

/** Everything about the app that macOS needs before the server runs. */
export interface AppConfig {
	name: string;
	identifier: string;
	version?: string;
	/** A square PNG, 1024px or larger, relative to the config file. */
	icon?: string;
	window?: WindowSpec;
	commands?: Record<string, CommandSpec>;
	/** Menus added between the app menu and the Window menu, in order. */
	menus?: MenuSpec[];
	dockMenu?: MenuItemSpec[];
	statusItem?: StatusItemSpec;
	settings?: Record<string, SettingSpec>;
	widgets?: Record<string, WidgetSpec>;
	/** URL schemes the app opens, such as `"notes"` for `notes://…`. */
	urlSchemes?: string[];
	fileTypes?: FileTypeSpec[];
	/** A JSON feed `updates.check()` reads, served over HTTPS. */
	updateFeed?: string;
	/** The line Finder and the About panel show, such as `"© 2026 Example Inc."`. */
	copyright?: string;
	/** An App Store category such as `"public.app-category.productivity"`. */
	category?: string;
	/** Runs the app with no Dock icon and no app menu, as a menu bar utility. */
	menuBarOnly?: boolean;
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
	"dockMenu" | "statusItem" | "settings"
> {
	dockMenu?: MenuItems;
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
	let { dockMenu, statusItem, settings, ...config } =
		typeof definition === "function" ? definition({ menu }) : definition;
	let app: DefinedApp<Settings> = {
		...config,
		settings: settings?.(settingBuilders) ?? ({} as Settings),
	};
	if (dockMenu !== undefined) app.dockMenu = dockMenu(itemBuilders);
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
