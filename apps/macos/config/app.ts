/**
 * The Notes app as macOS sees it: its tabbed windows, the commands its menus, a note's
 * right-click menu, the dock and the menu bar item run, its settings, widget, Services entry,
 * Shortcut, Handoff activity, file types and permissions. `sdxc-desktop build --config` reads it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineApp } from "@sdxc/desktop/config";

import { NOTE_ACTIVITY } from "./notes";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.sdxc.macos",
	version: "0.1.0",
	copyright: "© 2026 Sergio Xalambrí",
	category: "public.app-category.productivity",
	window: {
		width: 880,
		height: 640,
		minWidth: 480,
		minHeight: 360,
		tabbing: "preferred",
		newTab: "new-note",
		restore: true,
	},
	commands: {
		"new-note": { label: "New Note", shortcut: "cmd+n", href: "/" },
		"copy-latest": { label: "Copy Latest Note", shortcut: "cmd+shift+c" },
		"new-window": { label: "New Window", shortcut: "cmd+shift+n" },
		"lock-vault": { label: "Lock Private Note", shortcut: "cmd+l" },
		"quick-note": { label: "Quick Note", shortcut: "ctrl+option+cmd+n", global: true, href: "/" },
		"copy-note": { label: "Copy Note" },
		"open-note-window": { label: "Open in New Window" },
		"open-note-tab": { label: "Open in New Tab" },
		"remind-note": { label: "Remind Me Tomorrow" },
		"read-note": { label: "Read Aloud" },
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
			item.role("recent", "Open Recent Export"),
			item.separator(),
			item.submenu("Tabs", (tabs) => [
				tabs.role("selectNextTab"),
				tabs.role("selectPreviousTab"),
				tabs.role("moveTabToNewWindow"),
				tabs.role("mergeAllWindows"),
				tabs.separator(),
				tabs.role("toggleTabBar"),
				tabs.role("showAllTabs"),
			]),
			item.submenu("Find", (find) => [
				find.role("find"),
				find.role("findNext"),
				find.role("findPrevious"),
			]),
			item.separator(),
			item.link("About Notes", "/about"),
		]),
	],
	contextMenus: {
		note: (item) => [
			item.command("copy-note"),
			item.command("open-note-window"),
			item.command("open-note-tab"),
			item.separator(),
			item.command("remind-note"),
			item.command("read-note"),
		],
	},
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
	fileTypes: [{ name: "Notes text", extensions: ["md", "txt"], role: "viewer" }],
	services: {
		"save-as-note": { label: "New Note From Selection", sendTypes: ["text"] },
	},
	intents: {
		"add-note": {
			title: "Add Note",
			description: "Saves the text as the newest note.",
			parameters: { text: { title: "Text", type: "string" } },
			phrases: ["Add a note in {app}"],
			symbol: "note.text.badge.plus",
		},
	},
	activities: [NOTE_ACTIVITY],
	permissions: {
		camera: "Attach a photo to a note.",
		location: "Tag notes with where you wrote them.",
		reminders: "Turn a note into a reminder.",
	},
}));
