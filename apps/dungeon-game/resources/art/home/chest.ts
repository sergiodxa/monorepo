/**
 * The chest where crystals are kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, band, grain } from "../sketch";
import { drawn } from "../tileset";

import { WOOD } from "./wood";

/** The chest where crystals are kept: a rounded lid of boards held by golden bands. */
function drawChest(): Sketch {
	let sketch = new Sketch(28, 36)
		.fill(3, 0, 30, 1, "o")
		.fill(1, 1, 34, 27, "o")
		.fill(0, 3, 36, 25, "o")
		.fill(3, 1, 30, 1, "h")
		.fill(1, 2, 34, 9, "k");
	for (let y = 3; y < 11; y++) {
		let key = band(
			y,
			[
				[4, "h"],
				[7, "k"],
				[10, "K"],
			],
			"D",
		);
		sketch.fill(1, y, 34, 1, key);
	}
	sketch.fill(1, 6, 34, 1, "D").fill(1, 13, 34, 13, "k").fill(1, 13, 34, 1, "h");
	sketch
		.fill(1, 17, 34, 1, "D")
		.fill(1, 18, 34, 1, "h")
		.fill(1, 22, 34, 1, "D")
		.fill(1, 23, 34, 1, "k");
	sketch.each((x, y) => {
		let isWood = x > 0 && x < 35 && y > 13 && y < 26 && y !== 17 && y !== 22;
		return isWood && grain(x >> 2, y, 4) < 0.24 ? "K" : null;
	});
	for (let left of [4, 28]) {
		sketch
			.fill(left - 1, 1, 6, 26, "X")
			.fill(left, 1, 4, 25, "y")
			.fill(left, 1, 1, 25, "Y");
		sketch.fill(left + 3, 1, 1, 25, "z");
		for (let y of [4, 9, 15, 23]) sketch.stamp(["Yz"], left + 1, y);
	}
	sketch
		.fill(1, 11, 34, 2, "o")
		.fill(1, 11, 34, 1, "y")
		.fill(1, 25, 34, 1, "y")
		.fill(1, 26, 34, 1, "z");
	return sketch.stamp(
		[
			"oooooooo",
			"oYYyyyzo",
			"oYyyyyzo",
			"oyyooyzo",
			"oyyooyzo",
			"oyyyoyzo",
			"oyzzzzzo",
			".oooooo.",
		],
		14,
		9,
	);
}

/** The chest. */
export const CHEST: Bitmap = drawn(drawChest(), {
	...WOOD,
	Y: "#ffe9a0",
	y: "#e8b840",
	z: "#a87428",
});
