/**
 * Runs the shared base64 cases in Chromium, where `#platform/base64` must resolve the
 * portable variant, so Byte Sequences go through the runtime's own base64 methods or
 * `atob` and `btoa`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/base64";

import { BASE64_CASES } from "./base64.cases.js";

describe("#platform/base64 on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(BASE64_CASES)("$name", ({ run }) => {
		let { actual, expected } = run(platform);
		expect(actual).toEqual(expected);
	});
});
