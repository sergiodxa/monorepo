/**
 * Runs the shared signature cases inside workerd through `#platform/signature`, which must
 * resolve the Web Crypto variant there, so a Worker signs and verifies with the calls jose makes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/signature";

import { SIGNATURE_CASES } from "./signature.cases.js";

describe("#platform/signature on workerd", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(SIGNATURE_CASES)("$name", async ({ run }) => {
		let { actual, expected } = await run(platform);
		expect(actual).toEqual(expected);
	});
});
