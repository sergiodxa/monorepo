import { describe, expect, test } from "vitest";

/**
 * Runs the shared CRC-32 cases in Chromium through `#platform/crc32`, which must resolve
 * the portable variant there, so a browser bundle never carries the `node:zlib` one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/crc32";

import { CRC32_CASES } from "./crc32.cases.js";

describe("#platform/crc32 in a browser", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(CRC32_CASES)("answers $name", (check) => {
		let { actual, expected } = check.run(platform);
		expect(actual).toBe(expected);
	});
});
