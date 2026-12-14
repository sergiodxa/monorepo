import { describe, expect, test } from "vitest";

/**
 * Runs the shared decompression cases in Chromium through `#platform/decompress`, which
 * must resolve the TypeScript decoders there, so a browser bundle never carries `node:zlib`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/decompress";

import { DECOMPRESS_CASES } from "./decompress.cases.js";

describe("#platform/decompress in a browser", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(DECOMPRESS_CASES)("answers $name", (check) => {
		let { actual, expected } = check.run(platform);
		expect(actual).toEqual(expected);
	});
});
