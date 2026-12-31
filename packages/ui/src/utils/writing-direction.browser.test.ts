/**
 * Reads writing direction off real elements: an inherited `dir` counts, and only the
 * horizontal arrows trade places on a right-to-left page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test } from "vitest";

import { isRightToLeft, logicalArrowKey } from "./writing-direction.js";

/** Adds an element inside a box with the given direction and returns it. */
function mount(dir: "ltr" | "rtl"): HTMLElement {
	let box = document.createElement("div");
	box.dir = dir;
	let node = document.createElement("div");
	box.appendChild(node);
	document.body.appendChild(box);
	return node;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("isRightToLeft", () => {
	test("follows the direction an element inherits", () => {
		expect(isRightToLeft(mount("rtl"))).toBe(true);
		expect(isRightToLeft(mount("ltr"))).toBe(false);
	});
});

describe("logicalArrowKey", () => {
	test("keeps every key as pressed on a left-to-right page", () => {
		let node = mount("ltr");
		let keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "Home"];
		expect(keys.map((key) => logicalArrowKey(key, node))).toEqual(keys);
	});

	test("swaps the horizontal arrows alone on a right-to-left page", () => {
		let node = mount("rtl");
		let keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "Home"];
		expect(keys.map((key) => logicalArrowKey(key, node))).toEqual([
			"ArrowRight",
			"ArrowLeft",
			"ArrowUp",
			"Home",
		]);
	});
});
