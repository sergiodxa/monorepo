/**
 * Runs the shared signature cases in Chromium through `#platform/signature`, which must
 * resolve the Web Crypto variant there, so the package loads with no `node:crypto` in a browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/signature";

import { SIGNATURE_CASES } from "./signature.cases.js";

describe("#platform/signature on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(SIGNATURE_CASES)("$name", async ({ run }) => {
		let { actual, expected } = await run(platform);
		expect(actual).toEqual(expected);
	});
});
