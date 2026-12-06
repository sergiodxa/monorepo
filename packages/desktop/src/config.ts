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

/**
 * The app's declaration, kept with its literal types so the server's commands,
 * settings and widgets are checked against it.
 *
 * @example export default defineApp({ name: "Notes", identifier: "com.example.notes" });
 */
export function defineApp<const Config extends AppConfig>(config: Config): Config {
	return config;
}

/** Builders for menu entries, so a menu reads as a list of what it does. */
export const item = {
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
	submenu(label: string, items: MenuItemSpec[]): MenuItemSpec {
		return { type: "submenu", label, items };
	},
};

/** A top-level menu titled `label`. */
export function menu(label: string, items: MenuItemSpec[]): MenuSpec {
	return { label, items };
}

/** Builders for settings, typed by kind so each default matches its control. */
export const setting = {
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
