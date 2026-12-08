/**
 * Tests for the `AppConfig` schema `sdxc-desktop build --config` checks a config against:
 * the window's title bar, vibrancy, tabbing and restoration, the loopback port, activity
 * types, the find and tab roles, and how the settings lay out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { describe, expect, test } from "vitest";

import { APP_CONFIG, settingsProblem } from "./load-config.js";

/** The fields every config needs, around the part a test checks. */
const BASE = { name: "Notes", identifier: "com.example.notes" };

describe("APP_CONFIG", () => {
	test("keeps a widget's view, styled or its own, and requires a title", () => {
		let styled = {
			tint: { light: "#fff", dark: { r: 0, g: 0, b: 0 } },
			images: { logo: "logo.png" },
		};
		let widgets = {
			recent: { title: "Recent", description: "", families: ["small"], view: styled },
			stats: { title: "Stats", description: "", families: [], view: { swift: "w/Stats.swift" } },
		};
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, widgets });
		let untitled = { recent: { name: "Recent", description: "", families: [] } };

		expect(checked.success && checked.value.widgets).toEqual(widgets);
		expect(s.parseSafe(APP_CONFIG, { ...BASE, widgets: untitled }).success).toBe(false);
	});

	test("writes command and menu shortcuts in their ⌃⌥⇧⌘ spelling and rejects an unknown key", () => {
		let commands = { save: { label: "Save", shortcut: "Cmd+Alt+S" } };
		let menus = [
			{ label: "File", items: [{ type: "link", label: "A", href: "/", shortcut: "cmd+shift+a" }] },
		];
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, commands, menus });
		let rejected = s.parseSafe(APP_CONFIG, {
			...BASE,
			commands: { save: { label: "Save", shortcut: "hyper+s" } },
		});

		expect(checked.success && checked.value.commands?.save?.shortcut).toBe("option+cmd+s");
		expect(checked.success && checked.value.menus?.[0]?.items[0]).toMatchObject({
			shortcut: "shift+cmd+a",
		});
		expect(rejected.success).toBe(false);
	});

	test("accepts a window's title bar style and vibrancy", () => {
		let window = { width: 800, height: 600, titleBar: "hiddenInset", vibrancy: "sidebar" };
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, window });

		expect(checked.success && checked.value.window).toEqual(window);
	});

	test("rejects a title bar style macOS has no look for", () => {
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, window: { titleBar: "transparent" } });

		expect(checked.success).toBe(false);
	});

	test("accepts window tabbing, the new-tab target and activity types", () => {
		let window = { tabbing: "preferred", newTab: "new-note" };
		let activities = ["com.example.notes.note"];
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, window, activities });

		expect(checked.success && checked.value.window).toEqual(window);
		expect(checked.success && checked.value.activities).toEqual(activities);
	});

	test("accepts restoring windows at launch, and only as a boolean", () => {
		let accepted = s.parseSafe(APP_CONFIG, { ...BASE, window: { restore: true } });
		let rejected = s.parseSafe(APP_CONFIG, { ...BASE, window: { restore: "yes" } });

		expect(accepted.success && accepted.value.window).toEqual({ restore: true });
		expect(rejected.success).toBe(false);
	});

	test("accepts a loopback port, and only a whole one from 1024 to 65535", () => {
		let accepted = s.parseSafe(APP_CONFIG, { ...BASE, server: { port: 52100 } });

		expect(accepted.success && accepted.value.server).toEqual({ port: 52100 });
		for (let port of [80, 65536, 52100.5, "52100"]) {
			expect(s.parseSafe(APP_CONFIG, { ...BASE, server: { port } }).success).toBe(false);
		}
	});

	test("accepts nativeFetch as a boolean only", () => {
		let accepted = s.parseSafe(APP_CONFIG, { ...BASE, server: { nativeFetch: false } });

		expect(accepted.success && accepted.value.server).toEqual({ nativeFetch: false });
		expect(s.parseSafe(APP_CONFIG, { ...BASE, server: { nativeFetch: "no" } }).success).toBe(false);
	});

	test("accepts the webkit and bun runtimes, and no other", () => {
		let bun = s.parseSafe(APP_CONFIG, { ...BASE, runtime: "bun" });

		expect(bun.success && bun.value.runtime).toBe("bun");
		expect(s.parseSafe(APP_CONFIG, { ...BASE, runtime: "webkit" }).success).toBe(true);
		expect(s.parseSafe(APP_CONFIG, { ...BASE, runtime: "node" }).success).toBe(false);
	});

	test("rejects a tabbing mode macOS has no setting for", () => {
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, window: { tabbing: "always" } });

		expect(checked.success).toBe(false);
	});

	test("accepts the window tab roles in a menu", () => {
		let items = [
			"mergeAllWindows",
			"selectNextTab",
			"selectPreviousTab",
			"moveTabToNewWindow",
			"toggleTabBar",
			"showAllTabs",
		].map((role) => ({ type: "role", role }));
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, menus: [{ label: "Tabs", items }] });

		expect(checked.success).toBe(true);
	});

	test("accepts services and intents", () => {
		let services = {
			"save-as-note": {
				label: "New Note From Selection",
				sendTypes: ["text"],
				returnTypes: ["text"],
			},
		};
		let intents = {
			"add-note": {
				title: "Add Note",
				parameters: {
					text: { title: "Text", type: "string" },
					due: { title: "Due", type: "date", optional: true },
				},
				opensApp: false,
				phrases: ["Add a note in {app}"],
				symbol: "note.text",
			},
		};
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, services, intents });

		expect(checked.success && checked.value.services).toEqual(services);
		expect(checked.success && checked.value.intents).toEqual(intents);
	});

	test("rejects a service type and an intent parameter type macOS cannot carry", () => {
		let service = s.parseSafe(APP_CONFIG, {
			...BASE,
			services: { x: { label: "X", sendTypes: ["image"] } },
		});
		let intent = s.parseSafe(APP_CONFIG, {
			...BASE,
			intents: { x: { title: "X", parameters: { a: { title: "A", type: "color" } } } },
		});

		expect(service.success).toBe(false);
		expect(intent.success).toBe(false);
	});

	test("accepts the find roles in a menu", () => {
		let items = ["find", "findNext", "findPrevious"].map((role) => ({ type: "role", role }));
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, menus: [{ label: "Edit", items }] });

		expect(checked.success).toBe(true);
	});
});

describe("APP_CONFIG permissions", () => {
	test("accepts a reason per protected resource and the sandbox switch", () => {
		let permissions = { camera: "Scan documents.", speechRecognition: "Dictate notes." };
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, permissions, sandbox: true });

		expect(checked.success && checked.value.permissions).toEqual(permissions);
		expect(checked.success && checked.value.sandbox).toBe(true);
	});

	test("rejects a reason that is not text", () => {
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, permissions: { camera: true } });

		expect(checked.success).toBe(false);
	});
});

describe("APP_CONFIG capabilities and native sources", () => {
	test("accepts App ID capabilities, the Apple Music reason and the app's Swift files", () => {
		let config = {
			...BASE,
			capabilities: ["musickit", "shazamkit", "weatherkit"],
			permissions: { appleMusic: "Play the songs your notes mention." },
			native: { sources: ["native/Tempo.swift"] },
		};
		let checked = s.parseSafe(APP_CONFIG, config);

		expect(checked.success && checked.value).toEqual(config);
	});

	test("rejects a capability the host has no module for", () => {
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, capabilities: ["healthkit"] });

		expect(checked.success).toBe(false);
	});

	test("rejects a native source that is not a Swift file", () => {
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, native: { sources: ["native/Tempo.m"] } });

		expect(checked.success).toBe(false);
	});
});

describe("settings layout", () => {
	/** A toggle, the simplest setting. */
	let toggle = { type: "toggle", label: "On", default: true } as const;

	test("accepts tabs with sections and page rows, and page tabs", () => {
		let settings = {
			general: {
				type: "tab",
				label: "General",
				settings: {
					badge: toggle,
					more: { type: "section", label: "More", settings: { sync: toggle } },
					accounts: { type: "page", href: "/accounts" },
				},
			},
			account: { type: "page", label: "Account", href: "/account" },
		};

		expect(s.parseSafe(APP_CONFIG, { ...BASE, settings }).success).toBe(true);
		expect(settingsProblem({ ...BASE, settings } as never)).toBeNull();
	});

	test("refuses a page path outside the app and a tab inside a tab", () => {
		let outside = { account: { type: "page", href: "https://example.com" } };
		let nested = {
			general: {
				type: "tab",
				label: "G",
				settings: { inner: { type: "tab", label: "I", settings: {} } },
			},
		};

		expect(s.parseSafe(APP_CONFIG, { ...BASE, settings: outside }).success).toBe(false);
		expect(s.parseSafe(APP_CONFIG, { ...BASE, settings: nested }).success).toBe(false);
	});

	test("names a mix of tabs and settings, a dotted key, and a key a section repeats", () => {
		let mixed = { badge: toggle, general: { type: "tab", label: "G", settings: {} } };
		let dotted = { "a.b": toggle };
		let repeated = {
			badge: toggle,
			more: { type: "section", label: "More", settings: { badge: toggle } },
		};

		expect(settingsProblem({ ...BASE, settings: mixed } as never)).toBe(
			"settings holds tabs and pages, or settings and sections, never both",
		);
		expect(settingsProblem({ ...BASE, settings: dotted } as never)).toBe(
			"settings.a.b has a dot, which keys may not hold",
		);
		expect(settingsProblem({ ...BASE, settings: repeated } as never)).toBe(
			"settings declares badge twice",
		);
	});
});
