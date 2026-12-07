/**
 * The Notes app as macOS sees it: its tabbed windows, the commands its menus, a note's
 * right-click menu, the dock and the menu bar item run, its settings, widget, Services entry,
 * Shortcut, Handoff activity, file types and permissions, each label a key of the app's
 * messages that the build writes in every language. `sdxc-desktop build --config` reads it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineApp } from "@sdxc/desktop/config";

import intentset from "./intents";
import labels from "./labels";
import { NOTE_ACTIVITY } from "./notes";
import serviceset from "./services";
import settingset from "./settings";
import widgetset from "./widgets";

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
		"new-note": { label: labels.t("commands.new-note"), shortcut: "cmd+n", href: "/" },
		"copy-latest": { label: labels.t("commands.copy-latest"), shortcut: "shift+cmd+c" },
		"new-window": { label: labels.t("commands.new-window"), shortcut: "shift+cmd+n" },
		"lock-vault": { label: labels.t("commands.lock-vault"), shortcut: "cmd+l" },
		"copy-note": { label: labels.t("commands.copy-note") },
		"open-note-window": { label: labels.t("commands.open-note-window") },
		"open-note-tab": { label: labels.t("commands.open-note-tab") },
		"remind-note": { label: labels.t("commands.remind-note") },
		"read-note": { label: labels.t("commands.read-note") },
	},
	menus: [
		menu(labels.t("native.menus.notes"), (item) => [
			item.command("new-note"),
			item.command("copy-latest"),
			item.command("new-window"),
			item.separator(),
			item.link(labels.t("native.menus.privateNote"), "/vault", "shift+cmd+p"),
			item.command("lock-vault"),
			item.link(labels.t("native.menus.windows"), "/windows"),
			item.role("recent", labels.t("native.menus.recent")),
			item.separator(),
			item.submenu(labels.t("native.menus.tabs"), (tabs) => [
				tabs.role("selectNextTab"),
				tabs.role("selectPreviousTab"),
				tabs.role("moveTabToNewWindow"),
				tabs.role("mergeAllWindows"),
				tabs.separator(),
				tabs.role("toggleTabBar"),
				tabs.role("showAllTabs"),
			]),
			item.submenu(labels.t("native.menus.find"), (find) => [
				find.role("find"),
				find.role("findNext"),
				find.role("findPrevious"),
			]),
			item.separator(),
			item.link(labels.t("native.menus.about"), "/about"),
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
	settings: settingset,
	widgets: widgetset,
	urlSchemes: ["sdxc-notes"],
	fileTypes: [
		{ name: labels.t("native.fileTypes.notesText"), extensions: ["md", "txt"], role: "viewer" },
	],
	services: serviceset,
	intents: intentset,
	activities: [NOTE_ACTIVITY],
	permissions: {
		camera: labels.t("about.permissions.reasons.camera"),
		location: labels.t("about.permissions.reasons.location"),
		reminders: labels.t("about.permissions.reasons.reminders"),
		microphone: labels.t("about.permissions.reasons.microphone"),
		appleMusic: labels.t("about.permissions.reasons.appleMusic"),
	},
	capabilities: ["musickit", "shazamkit", "weatherkit"],
	localization: labels,
}));
