/**
 * The entrance to the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** Where the arch turns from its pillars, and how far its stones and its opening go. */
const ARCH = { middle: 79.5, spring: 78, outer: 77, inner: 50 } as const;

/** Marks cut in the stones of the arch, which still glow. */
const RUNES: ReadonlyArray<Grid> = [
	["!..!", "!!!!", "..!.", "..!.", ".!!."],
	[".!!.", "!..!", ".!!.", ".!..", ".!!!"],
	["!.!.", "!.!!", "!!!.", "!...", "!..."],
];

/** The stones of the arch, cut long ago: uneven, chipped and with moss in their joints. */
function stoneAt(x: number, y: number): string | null {
	let { middle, outer, inner, spring } = ARCH;
	let far = Math.hypot(x - middle, Math.min(0, y - spring));
	let chip = grain(x >> 2, y >> 2, 120) > 0.8 ? 3 : 0;
	if (far > outer - chip || far < inner) return null;
	if (far > outer - chip - 1.5) return "0";
	let isPillar = y >= spring;
	let along = isPillar ? (y - spring) / 21 : (Math.atan2(spring - y, x - middle) / Math.PI) * 11;
	let stone = Math.floor(along);
	let width = isPillar ? 21 : 18;
	let from = (along - stone) * width;
	let ring = far > (outer + inner) / 2 + 3;
	if (from < 1.4 || from > width - 0.8) return grain(x, y, 121) > 0.75 ? "L" : "Y";
	if (Math.abs(far - (outer + inner) / 2 - 3) < 0.8) return "Y";
	if (far < inner + 2) return "8";
	if (grain(x >> 1, y >> 1, 122) > 0.95) return "Y";
	let light = (x - middle) / outer + grain(stone + (ring ? 20 : 0), x > middle ? 1 : 2, 123) * 0.7;
	if (from < 3.2 || (far > outer - 5 && x < middle)) return "U";
	return band(
		light + (grain(x, y, 124) > 0.9 ? 0.3 : 0),
		[
			[-0.25, "U"],
			[0.45, "V"],
			[0.95, "W"],
		],
		"X",
	);
}

/** What shows inside of the arch: old steps that go down into a blue glow. */
function depthsAt(x: number, y: number): string {
	let { inner, middle } = ARCH;
	let from = 112;
	if (y > from) {
		let step = Math.floor((y - from - 1) / 8);
		let half = 31 + step * 3.4;
		if (Math.abs(x - middle) > half) return "9";
		let line = (y - from - 1) % 8;
		if (line === 0 && grain(x >> 1, step, 125) > 0.85) return "s";
		return band(
			line,
			[
				[2, "p"],
				[5, "r"],
			],
			"t",
		);
	}
	if (grain(x, y, 126) > 0.993) return "N";
	let glow = Math.hypot((x - middle) * 1.25, y - from - 4) + grain(x, y, 127) * 9;
	return band(
		glow,
		[
			[18, "p"],
			[32, "q"],
			[48, "r"],
			[62, "s"],
			[inner + 24, "t"],
			[inner + 34, "ε"],
		],
		"9",
	);
}

/** The entrance to the dungeon, five tiles by five: older and larger than any door of the town. */
export function drawEntrance(): Sketch {
	let size = TILE * 5;
	let { inner, middle, outer, spring } = ARCH;
	let sketch = new Sketch(size, size).each((x, y) => {
		let far = Math.hypot(x - middle, Math.min(0, y - spring));
		if (far < inner - 1.5) return depthsAt(x, y);
		return far < inner ? "0" : stoneAt(x, y);
	});
	for (let x of [Math.round(middle - outer) - 1, Math.round(middle + inner) - 2]) {
		let width = outer - inner + 4;
		for (let [y, height] of [
			[spring - 5, 9],
			[size - 13, 13],
		] as const) {
			sketch
				.fill(x, y, width, height, "0")
				.fill(x + 1, y + 1, width - 2, height - 2, "V")
				.fill(x + 1, y + 1, width - 2, 2, "U")
				.fill(x + width - 6, y + 3, 5, height - 4, "W")
				.fill(x + 1, y + height - 3, width - 2, 2, "X");
		}
	}
	let turns = [0.23, 0.36, 0.64, 0.77];
	for (let [index, turn] of turns.entries()) {
		let far = (outer + inner) / 2 - 6;
		let x = Math.round(middle - 2 + Math.cos(turn * Math.PI) * far);
		sketch.stamp(RUNES[index % 3]!, x, Math.round(spring - 2 - Math.sin(turn * Math.PI) * far));
	}
	sketch
		.fill(65, 0, 30, 32, "0")
		.fill(66, 1, 28, 30, "V")
		.fill(66, 1, 28, 3, "U")
		.fill(89, 4, 5, 27, "X")
		.fill(66, 28, 28, 3, "X");
	return sketch.stamp(
		[
			".....0000.....",
			"...00gggg00...",
			"..0gNNNNNNO0..",
			"..0N!NNNN!O0..",
			".0gNNNNNNNNO0.",
			".0N000NN000O0.",
			".0N0?0NN0?0O0.",
			".0N000NN000O0.",
			".0NNNN00NNNO0.",
			"..0NNN00NNO0..",
			"...0NNNNNO0...",
			"...0N0N0NO0...",
			"...0N0N0NO0...",
			"....000000....",
		],
		73,
		8,
	);
}

/** The entrance, open, with the steps that go down. */
export const ENTRANCE: Bitmap = drawn(drawEntrance(), TOWN_PALETTE);
