/**
 * Runs the shared v4 cases in Chromium through `@sdxc/uuid/v4`, where `#platform/v4` must
 * resolve the portable variant, so the runtime's own Web Crypto generator writes every value.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/v4";

import { generateUUID } from "../v4.js";

import { V4_CASES } from "./v4.cases.js";

describe("#platform/v4 on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(V4_CASES)("$name", ({ run }) => {
		let { actual, expected } = run(generateUUID);
		expect(actual).toEqual(expected);
	});
});
