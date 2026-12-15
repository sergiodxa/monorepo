/**
 * Runs the shared escape cases on Chromium, where `#platform/escape` must resolve the
 * portable variant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/escape";

import { ESCAPE_CASES } from "./escape.cases.js";

describe("#platform/escape on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(ESCAPE_CASES)("$name", (entry) => {
		expect(platform.escapeMarkup(entry.text)).toBe(entry.expected);
	});
});
