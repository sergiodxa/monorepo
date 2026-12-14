import { describe, expect, test } from "vitest";

/**
 * Runs the shared zlib cases inside workerd through `#platform/zlib`, which must resolve the
 * compression streams there. workerd reports a compression stream that fails or is aborted
 * as an unhandled rejection however it is observed, so those cases run in Chromium and on Node.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/zlib";

import { ZLIB_CASES } from "./zlib.cases.js";

describe("#platform/zlib on workerd", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(ZLIB_CASES.filter((check) => !check.fails))("answers $name", async (check) => {
		let { actual, expected } = await check.run(platform);
		expect(actual).toEqual(expected);
	});
});
