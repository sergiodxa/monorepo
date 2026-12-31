/**
 * The chest of a room, which keeps its front in the same place as it opens and empties.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Grid } from "../sprite";

import { Sketch } from "../sketch";

/** Its colors: wood, iron, gold and the red lining. */
const PALETTES = {
	default: {
		o: "#1d1626",
		n: "#d89850",
		k: "#a86830",
		K: "#784420",
		D: "#4c2818",
		l: "#d4dae4",
		a: "#8890a4",
		A: "#545c70",
		y: "#ffe080",
		Y: "#d89830",
		i: "#241420",
		c: "#a03048",
		C: "#701f38",
	},
};

/** The size of every frame, in pixels, and the row where its front begins. */
const CHEST = { width: 36, height: 38, front: 21 } as const;

/** Draws the front of a chest, the same open or closed. */
function chestFront(sketch: Sketch): Sketch {
	let { front, height, width } = CHEST;
	sketch.fill(1, front, width - 2, height - front, "o").fill(2, front + 1, width - 4, 14, "k");
	for (let row of [front + 5, front + 10]) sketch.fill(2, row, width - 4, 1, "D");
	for (let row of [front + 1, front + 6, front + 11]) sketch.fill(2, row, width - 4, 1, "n");
	sketch.fill(2, front + 14, width - 4, 2, "K");
	for (let x of [2, width - 7]) {
		sketch
			.fill(x - 1, front, 7, height - front - 1, "o")
			.fill(x, front + 1, 5, 15, "a")
			.fill(x, front + 1, 1, 15, "l")
			.fill(x + 4, front + 1, 1, 15, "A");
		for (let y of [front + 3, front + 12]) sketch.fill(x + 2, y, 1, 1, "o");
	}
	return sketch;
}

/** The lock, over the edge of the lid. */
const LOCK: Grid = [
	".oooooo.",
	"oyyyyyYo",
	"oyYYYYYo",
	"oyYooYYo",
	"oyYooYYo",
	"oyYYoYYo",
	"oYYYYYYo",
	".oooooo.",
];

/** The straps that go over the lid. */
function strap(sketch: Sketch, from: number, to: number): void {
	for (let x of [2, CHEST.width - 7]) {
		sketch
			.fill(x - 1, from, 7, to - from, "o")
			.fill(x, from, 5, to - from, "a")
			.fill(x, from, 1, to - from, "l")
			.fill(x + 4, from, 1, to - from, "A");
	}
}

/** Draws the chest shut, with its rounded lid. */
function closedChest(): string[] {
	let { front, height, width } = CHEST;
	let sketch = chestFront(new Sketch(height, width));
	sketch
		.fill(3, 5, width - 6, 1, "o")
		.fill(2, 6, width - 4, 1, "o")
		.fill(1, 7, width - 2, 15, "o");
	sketch
		.fill(3, 6, width - 6, 1, "n")
		.fill(2, 7, width - 4, 14, "k")
		.fill(2, 7, width - 4, 3, "n");
	sketch
		.fill(2, 12, width - 4, 1, "D")
		.fill(2, 13, width - 4, 1, "n")
		.fill(2, 17, width - 4, 4, "K");
	strap(sketch, 7, 21);
	sketch.fill(1, front, width - 2, 1, "o");
	return sketch.stamp(LOCK, width / 2 - 4, front - 3).grid();
}

/** Draws the chest open, with its lid thrown back over a lining and the glow of what it holds. */
function openChest(isEmpty: boolean): string[] {
	let { front, height, width } = CHEST;
	let sketch = chestFront(new Sketch(height, width));
	sketch.fill(3, 0, width - 6, 1, "o").fill(1, 1, width - 2, front, "o");
	sketch.fill(3, 1, width - 6, 1, "n").fill(2, 2, width - 4, 10, "k");
	strap(sketch, 1, 12);
	sketch
		.fill(6, 3, width - 12, 9, "o")
		.fill(7, 4, width - 14, 8, "c")
		.fill(7, 4, width - 14, 2, "C");
	sketch.fill(2, 12, width - 4, 9, "i").fill(2, 12, width - 4, 1, "o");
	if (!isEmpty) {
		sketch.each((x, y) => {
			let rise = 4 - Math.abs(x - width / 2 + 0.5) / 4;
			if (y < front - rise - 1 || y >= front || x < 4 || x > width - 5) return null;
			if (y < front - rise) return "Y";
			return (x * 3 + y * 5) % 7 < 2 ? "Y" : "y";
		});
	}
	sketch.fill(1, front, width - 2, 1, "o");
	return sketch.grid();
}

/** A chest: shut, open with what it holds, and open once it is empty, with two pixels for each unit. */
export const CHEST_SPRITE = new Sprite({
	frames: {
		closed: Bitmap.parse(closedChest(), { palettes: PALETTES }),
		open: Bitmap.parse(openChest(false), { palettes: PALETTES }),
		empty: Bitmap.parse(openChest(true), { palettes: PALETTES }),
	},
});
