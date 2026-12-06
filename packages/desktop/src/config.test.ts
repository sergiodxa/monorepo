/**
 * `defineApp` turns a declaration with builder callbacks into the plain config the build
 * writes for Swift, keeping the settings' literal types for the server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, expectTypeOf, test } from "vitest";

import type { SettingsOf, SettingValues } from "./native/settings.js";

import { defineApp } from "./config.js";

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
			settings: {},
		});
	});

	test("builds each named context menu from its callback", () => {
		let app = defineApp({
			name: "Notes",
			identifier: "com.example.notes",
			commands: {
				pin: { label: "Pin" },
				capture: { label: "Quick Capture", shortcut: "cmd+shift+space", global: true },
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
		expect(app.commands?.capture?.global).toBe(true);
	});

	test("builds the settings from their callback and keeps each kind's value type", () => {
		let app = defineApp({
			name: "Notes",
			identifier: "com.example.notes",
			settings: (setting) => ({
				badge: setting.toggle({ label: "Badge", default: true }),
				rows: setting.number({ label: "Rows", default: 3, min: 1 }),
				order: setting.select({
					label: "Order",
					default: "newest",
					options: [{ value: "newest", label: "Newest first" }],
				}),
			}),
		});

		expect(app.settings).toEqual({
			badge: { type: "toggle", label: "Badge", default: true },
			rows: { type: "number", label: "Rows", default: 3, min: 1 },
			order: {
				type: "select",
				label: "Order",
				default: "newest",
				options: [{ value: "newest", label: "Newest first" }],
			},
		});
		expectTypeOf<SettingValues<SettingsOf<typeof app>>>().toEqualTypeOf<{
			badge: boolean;
			rows: number;
			order: string;
		}>();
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

	test("answers a plain config with no menus or settings as written, with empty settings", () => {
		expect(defineApp({ name: "Notes", identifier: "com.example.notes" })).toEqual({
			name: "Notes",
			identifier: "com.example.notes",
			settings: {},
		});
	});
});
