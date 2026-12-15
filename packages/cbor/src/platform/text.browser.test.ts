/**
 * Runs the shared text cases in Chromium through `encode`, where `#platform/text` must
 * resolve the portable variant, so long strings go through `TextEncoder#encodeInto`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/text";

import { TEXT_CASES, throughEncode } from "./text.cases.js";

describe("#platform/text on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(TEXT_CASES)("$name", (entry) => {
		expect(throughEncode(entry)).toBe(entry.expected);
	});
});
