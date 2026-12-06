/**
 * Tests for the `AppConfig` schema `sdxc-desktop build --config` checks a config against:
 * the window's title bar and vibrancy, and the find menu roles.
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

	test("accepts the find roles in a menu", () => {
		let items = ["find", "findNext", "findPrevious"].map((role) => ({ type: "role", role }));
		let checked = s.parseSafe(APP_CONFIG, { ...BASE, menus: [{ label: "Edit", items }] });

		expect(checked.success).toBe(true);
	});
});
