/**
 * Tests for the `AppConfig` schema `sdxc-desktop build --config` checks a config against:
 * the window's title bar, vibrancy, tabbing and restoration, activity types, and the find
 * and tab roles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { describe, expect, test } from "vitest";

import { APP_CONFIG } from "./load-config.js";

/** The fields every config needs, around the part a test checks. */
const BASE = { name: "Notes", identifier: "com.example.notes" };

describe("APP_CONFIG", () => {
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
