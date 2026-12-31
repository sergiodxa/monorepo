/**
 * The axe of a companion is solid: the floor and whoever is behind it never show through its blade.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { AXE_IN_HAND } from "./axe-in-hand";

test("the blade has no holes", () => {
	let around = AXE_IN_HAND.pad(1).fill(0, 0, "o");
	let holes = Array.from({ length: around.pixelCount }, (_, at) =>
		around.get(at % around.width, Math.floor(at / around.width)),
	).filter((color) => color === null);

	expect(holes).toHaveLength(0);
});
