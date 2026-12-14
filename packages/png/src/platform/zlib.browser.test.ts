import { describe, expect, test } from "vitest";

/**
 * Runs the shared zlib cases in Chromium through `#platform/zlib`, which must resolve the
 * compression streams there, so a browser bundle never carries the `node:zlib` variant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/zlib";

import { ZLIB_CASES } from "./zlib.cases.js";

describe("#platform/zlib in a browser", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(ZLIB_CASES)("answers $name", async (check) => {
		let { actual, expected } = await check.run(platform);
		expect(actual).toEqual(expected);
	});
});
