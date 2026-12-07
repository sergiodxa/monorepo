/**
 * `defineApp` turns a declaration with builder callbacks into the plain config the build
 * writes for Swift, with the settings catalog passed through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { IntentSpec, StatusItemSpec } from "./config.js";

import { defineApp } from "./config.js";
import * as settings from "./macos/settings.js";

describe("defineApp", () => {
	test("builds menus, the dock menu and the menu bar item from their callbacks", () => {
		let app = defineApp(({ menu }) => ({
			name: "Notes",
			identifier: "com.example.notes",
			commands: { "new-note": { label: "New Note", shortcut: "cmd+n" } },
			menus: [
				menu("Notes", (item) => [
					item.command("new-note"),
					item.separator(),
					item.submenu("More", (more) => [more.link("About", "/about", "cmd+i")]),
				]),
			],
			dockMenu: (item) => [item.command("new-note")],
			statusItem: { symbol: "note.text", items: (item) => [item.role("quit", "Quit Notes")] },
		}));

		expect(app).toEqual({
			name: "Notes",
			identifier: "com.example.notes",
			commands: { "new-note": { label: "New Note", shortcut: "cmd+n" } },
			menus: [
				{
					label: "Notes",
					items: [
						{ type: "command", command: "new-note" },
						{ type: "separator" },
						{
							type: "submenu",
							label: "More",
							items: [{ type: "link", label: "About", href: "/about", shortcut: "cmd+i" }],
						},
					],
				},
			],
			dockMenu: [{ type: "command", command: "new-note" }],
			statusItem: {
				symbol: "note.text",
				items: [{ type: "role", role: "quit", label: "Quit Notes" }],
			},
		});
	});

	test("builds each named context menu from its callback", () => {
		let app = defineApp({
			name: "Notes",
			identifier: "com.example.notes",
			commands: {
				pin: { label: "Pin" },
				capture: { label: "Quick Capture", shortcut: "shift+cmd+space" },
			},
			contextMenus: {
				note: (item) => [item.command("pin"), item.separator(), item.role("copy")],
				folder: (item) => [item.link("Open", "/folders")],
			},
		});

		expect(app.contextMenus).toEqual({
			note: [
				{ type: "command", command: "pin" },
				{ type: "separator" },
				{ type: "role", role: "copy" },
			],
			folder: [{ type: "link", label: "Open", href: "/folders" }],
		});
	});

	test("passes a settings catalog through as written", () => {
		let catalog = settings.define({
			general: settings.tab(
				{ label: "General" },
				{ badge: settings.toggle({ label: "Badge", default: true }) },
			),
		});
		let app = defineApp({ name: "Notes", identifier: "com.example.notes", settings: catalog });

		expect(app.settings).toEqual({
			general: {
				type: "tab",
				label: "General",
				settings: { badge: { type: "toggle", label: "Badge", default: true } },
			},
		});
	});

	test("keeps the window's tabbing, its tab roles and the activity types", () => {
		let app = defineApp(({ menu }) => ({
			name: "Notes",
			identifier: "com.example.notes",
			window: { tabbing: "preferred", newTab: "/notes/new" },
			activities: ["com.example.notes.note"],
			menus: [menu("Tabs", (item) => [item.role("mergeAllWindows"), item.role("showAllTabs")])],
		}));

		expect(app.window).toEqual({ tabbing: "preferred", newTab: "/notes/new" });
		expect(app.activities).toEqual(["com.example.notes.note"]);
		expect(app.menus?.[0]?.items).toEqual([
			{ type: "role", role: "mergeAllWindows" },
			{ type: "role", role: "showAllTabs" },
		]);
	});

	test("answers a plain config with no menus or settings as written", () => {
		expect(defineApp({ name: "Notes", identifier: "com.example.notes" })).toEqual({
			name: "Notes",
			identifier: "com.example.notes",
		});
	});

	test("types the menu bar item's and an intent's symbol as SF Symbol names", () => {
		let item: StatusItemSpec = { symbol: "note.text", items: [] };
		let intent: IntentSpec = { title: "Add Note", symbol: "note.text.badge.plus" };
		// @ts-expect-error -- a name outside the SF Symbols catalog is refused
		let unknown: StatusItemSpec = { symbol: "note.txet", items: [] };

		expect([item.symbol, intent.symbol, unknown.symbol]).toEqual([
			"note.text",
			"note.text.badge.plus",
			"note.txet",
		]);
	});
});
