/**
 * Runs the shared reader cases in Chromium through `parse`, where `#platform/reader` must resolve
 * the portable variant, so unquoted fields end at `indexOf` cursors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/reader";

import { outcome, READER_CASES, throughParse } from "./reader.cases.js";

describe("#platform/reader on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(READER_CASES)("$name", (entry) => {
		expect(outcome(throughParse, entry)).toEqual(entry.expected);
	});
});
