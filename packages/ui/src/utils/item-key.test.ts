/**
 * Unit tests for {@link "./item-key"}: a keyed element hands its key on, and an unkeyed
 * element, a string or nothing falls back to the position given.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createElement } from "@remix-run/component";
import { describe, expect, test } from "vitest";

import { itemKey } from "./item-key.js";

describe("itemKey", () => {
	test("returns the key set on an element", () => {
		expect(itemKey(createElement("li", { key: "a" }), 0)).toBe("a");
		expect(itemKey(createElement("li", { key: 7 }), 0)).toBe(7);
	});

	test("falls back when the node carries no key", () => {
		expect(itemKey(createElement("li", {}), 3)).toBe(3);
		expect(itemKey("text", 4)).toBe(4);
		expect(itemKey(null, 5)).toBe(5);
		expect(itemKey([createElement("li", { key: "x" })], 6)).toBe(6);
	});
});
