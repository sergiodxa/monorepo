/**
 * The Notes app as macOS sees it: its window, the commands its menus, dock menu and
 * menu bar item run (new windows and the private note's lock among them), the settings its Settings window shows, and the widget the server
 * fills. `sdxc-desktop build --config` reads it, and the server reads it typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineApp } from "@sdxc/desktop/config";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.sdxc.macos",
	version: "0.1.0",
	copyright: "© 2026 Sergio Xalambrí",
	category: "public.app-category.productivity",
	window: { width: 880, height: 640, minWidth: 480, minHeight: 360 },
	commands: {
		"new-note": { label: "New Note", shortcut: "cmd+n", href: "/" },
		"copy-latest": { label: "Copy Latest Note", shortcut: "cmd+shift+c" },
		"new-window": { label: "New Window", shortcut: "cmd+shift+n" },
		"lock-vault": { label: "Lock Private Note", shortcut: "cmd+l" },
	},
	menus: [
		menu("Notes", (item) => [
			item.command("new-note"),
			item.command("copy-latest"),
			item.command("new-window"),
			item.separator(),
			item.link("Private Note", "/vault", "cmd+shift+p"),
			item.command("lock-vault"),
			item.link("Windows", "/windows"),
			item.separator(),
			item.link("About Notes", "/about"),
		]),
	],
	dockMenu: (item) => [
		item.command("new-note"),
		item.command("new-window"),
		item.command("copy-latest"),
	],
	statusItem: {
		symbol: "note.text",
		items: (item) => [
			item.command("new-note"),
			item.command("copy-latest"),
			item.separator(),
			item.role("quit"),
		],
	},
	settings: (setting) => ({
		order: setting.select({
			label: "Show notes",
			default: "newest",
			options: [
				{ value: "newest", label: "Newest first" },
				{ value: "oldest", label: "Oldest first" },
			],
		}),
		badge: setting.toggle({
			label: "Show the note count on the dock icon",
			default: true,
		}),
		notify: setting.toggle({
			label: "Notify when a note is saved",
			default: false,
			description: "macOS asks for permission the first time.",
		}),
		widgetRows: setting.number({
			label: "Notes in the widget",
			default: 3,
			min: 1,
			max: 5,
			step: 1,
		}),
	}),
	widgets: {
		recent: {
			name: "Recent notes",
			description: "Your latest notes.",
			families: ["small", "medium"],
		},
	},
	urlSchemes: ["sdxc-notes"],
}));
