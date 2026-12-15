/**
 * Runs the shared v7 cases in Chromium through `#platform/v7`, which must resolve the portable
 * variant there, and generates through `@sdxc/uuid/v7`, so values keep their layout and order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/v7";

import { generateUUID } from "../v7.js";

import { V7_CASES } from "./v7.cases.js";

describe("#platform/v7 on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(V7_CASES)("$name", ({ run }) => {
		let { actual, expected } = run(platform);
		expect(actual).toBe(expected);
	});

	test("generates sorted v7 values through @sdxc/uuid/v7", () => {
		let ids = Array.from({ length: 2000 }, () => generateUUID());
		for (let id of ids) {
			expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
		}
		expect(new Set(ids).size).toBe(ids.length);
		expect([...ids].sort()).toEqual(ids);
	});
});
