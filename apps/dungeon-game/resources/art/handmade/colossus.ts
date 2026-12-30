/**
 * The fallen colossus: a giant of stone on its back, broken in two at the waist, with a crown, a beard and
 * the hilt of its sword still in its hands. Nobody remembers who it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../sketch";

import type { Scenery } from "./scenery";
import type { Material, Relief } from "./sculpture";

import { ball, disc, isCracked, panel, plate, rod, Sculpture, turned, worked } from "./sculpture";

/** What the colossus is made of, and what grew on it. */
const MATERIALS = {
	stone: ["#2b2d3a", "#474b58", "#686d76", "#8d9292", "#b3b5aa", "#d8d8c6"],
	carved: ["#22242f", "#383b48", "#545864", "#747a80", "#989c98", "#c0c2b4"],
	moss: ["#16301f", "#23482a", "#366535", "#528540", "#78a650", "#a8ca6c"],
} as const satisfies Record<string, Material>;

/** How deep the statue is, in pixels of its near side. */
const DEPTH = 9;

/** Stone with the cracks and the pits of a long time. */
function aged(relief: Relief, salt: number): Relief {
	return worked(relief, (x, y, light) => {
		let pit = grain(x >> 1, y >> 1, salt) > 0.95 ? 0.16 : 0;
		return light * 0.92 - pit - (isCracked(x, y, salt, 39) ? 0.38 : 0);
	});
}

/** Puts some shapes of stone together with the near side of all of them under the first. */
function build(
	drawing: Sculpture,
	shapes: ReadonlyArray<readonly ["carved" | "stone", Relief]>,
): void {
	for (let [, relief] of shapes) {
		drawing.add("stone", (x, y) => (relief(x, y - DEPTH) === null ? null : 0.12));
	}
	for (let [index, [material, relief]] of shapes.entries()) {
		drawing.add(material, aged(relief, index + 11));
	}
}

/** Leaves moss over the stone, thicker at the middle of each patch. */
function overgrow(
	drawing: Sculpture,
	patches: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [cx, cy, size] of patches) {
		let patch = ball({ x: cx, y: cy }, size, size * 0.6);
		drawing.add(
			"moss",
			(x, y) => {
				let light = patch(x, y);
				let far = Math.hypot((x - cx) / size, (y - cy) / size / 0.6);
				return light === null || grain(x >> 1, y >> 1, 31) < far * far * 0.9 ? null : light * 0.9;
			},
			false,
		);
	}
}

/** Leaves broken stones by the middle and the size of each. */
function scatter(
	drawing: Sculpture,
	stones: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [x, y, size] of stones) {
		let stone = ball({ x, y }, size, size * 0.75);
		drawing.add(
			"stone",
			worked(stone, (px, py, light) => light + (px - x + (py - y) * 2 < 0 ? 0.1 : -0.18)),
		);
	}
}

/** How far to the right the stone is broken at a height, so both halves have the same ragged edge. */
function breakAt(y: number): number {
	return (grain(y >> 3, 2, 21) - 0.5) * 16 + (grain(y >> 1, 4, 22) - 0.5) * 4;
}

/** Draws the head, the chest and the arms. */
function drawChest(): Sculpture {
	let drawing = new Sculpture(6, 4, MATERIALS);
	let around = { x: 38, y: 66 };
	let head = (relief: Relief) => turned(relief, around, -90);
	let cut =
		(relief: Relief): Relief =>
		(x, y) =>
			x > 180 + breakAt(y) ? null : relief(x, y);
	drawing.shade(disc({ x: 96, y: 112 }, 94, 13, 1));
	build(drawing, [
		[
			"carved",
			plate(
				[
					{ x: 62, y: 22 },
					{ x: 88, y: 14 },
					{ x: 88, y: 112 },
					{ x: 62, y: 106 },
				],
				0.4,
			),
		],
		[
			"stone",
			cut(
				plate(
					[
						{ x: 74, y: 22 },
						{ x: 112, y: 22 },
						{ x: 196, y: 34 },
						{ x: 196, y: 94 },
						{ x: 112, y: 108 },
						{ x: 74, y: 108 },
					],
					(_, y) => 0.95 - Math.abs(y - 54) * 0.011,
				),
			),
		],
		["carved", cut(panel({ x: 150, y: 30 }, 14, 72, (x) => 0.85 - Math.abs(x - 6) * 0.06))],
		["stone", ball({ x: 86, y: 28 }, 18, 17)],
		["stone", ball({ x: 86, y: 102 }, 18, 17)],
	]);
	for (let side of [-1, 1]) {
		let muscle = ball({ x: 112, y: 65 + side * 18 }, 24, 17);
		drawing.add(
			"stone",
			aged(
				worked(muscle, (_x, _y, light) => light + 0.06),
				15 + side,
			),
			false,
		);
		drawing.add(
			"carved",
			(x, y) =>
				Math.abs(Math.hypot((x - 112) / 24, (y - 65 - side * 18) / 17) - 1) < 0.05 && x > 112
					? 0.2
					: null,
			false,
		);
	}
	drawing.add("carved", panel({ x: 90, y: 64 }, 58, 2, 0.15), false);
	for (let fold of [128, 140]) drawing.add("carved", panel({ x: fold, y: 46 }, 2, 38, 0.2), false);
	build(drawing, [
		["stone", rod({ x: 92, y: 28 }, { x: 138, y: 36 }, 13, 11)],
		["stone", rod({ x: 92, y: 102 }, { x: 138, y: 92 }, 13, 11)],
		["stone", rod({ x: 138, y: 34 }, { x: 126, y: 58 }, 10, 8)],
		["stone", rod({ x: 138, y: 94 }, { x: 126, y: 72 }, 10, 8)],
	]);
	build(drawing, [
		["carved", rod({ x: 104, y: 65 }, { x: 148, y: 65 }, 5)],
		["carved", cut(rod({ x: 148, y: 65 }, { x: 196, y: 65 }, 8))],
		["carved", rod({ x: 148, y: 44 }, { x: 148, y: 87 }, 5)],
		["carved", ball({ x: 101, y: 65 }, 8)],
	]);
	for (let finger = 0; finger < 4; finger++) {
		drawing.add("stone", aged(ball({ x: 113 + finger * 7, y: 62 }, 4.5, 9), 40 + finger));
	}
	build(drawing, [
		[
			"carved",
			head(
				plate(
					[
						{ x: 14, y: 34 },
						{ x: 12, y: 58 },
						{ x: 64, y: 58 },
						{ x: 62, y: 34 },
						{ x: 55, y: 44 },
						{ x: 47, y: 32 },
						{ x: 38, y: 42 },
						{ x: 29, y: 32 },
						{ x: 21, y: 44 },
					],
					0.62,
				),
			),
		],
		["stone", head(ball({ x: 38, y: 68 }, 25, 27))],
		["carved", head(panel({ x: 12, y: 50 }, 52, 10, (x) => 0.85 - Math.abs(x - 22) * 0.014))],
	]);
	for (let gem of [22, 38, 54]) drawing.add("stone", head(ball({ x: gem, y: 55 }, 3.5)));
	for (let side of [-1, 1]) {
		drawing.add("carved", head(disc({ x: 38 + side * 10, y: 71 }, 6, 3.4, 0.2)));
		drawing.add(
			"stone",
			head(rod({ x: 38 + side * 4, y: 66 }, { x: 38 + side * 17, y: 63 }, 2.6)),
			false,
		);
	}
	drawing.add("stone", aged(head(rod({ x: 38, y: 65 }, { x: 38, y: 81 }, 3.5, 6)), 45));
	let beard = plate(
		[
			{ x: 16, y: 80 },
			{ x: 60, y: 80 },
			{ x: 54, y: 104 },
			{ x: 38, y: 116 },
			{ x: 22, y: 104 },
		],
		(x, y) => 0.6 + Math.sin(x * 0.9 + Math.sin(y * 0.2)) * 0.2 - (y - 80) * 0.004,
	);
	drawing.add("carved", head(beard));
	drawing.add("carved", head(disc({ x: 38, y: 88 }, 9, 2.6, 0.08)), false);
	overgrow(drawing, [
		[84, 24, 13],
		[160, 40, 15],
		[58, 96, 12],
		[168, 88, 12],
	]);
	scatter(drawing, [
		[182, 112, 7],
		[172, 118, 5],
		[186, 24, 5],
	]);
	return drawing;
}

/** Draws the skirt of its armor, its legs and its feet. */
function drawLegs(): Sculpture {
	let drawing = new Sculpture(6, 4, MATERIALS);
	let cut =
		(relief: Relief): Relief =>
		(x, y) =>
			x < 12 + breakAt(y) ? null : relief(x, y);
	drawing.shade(disc({ x: 96, y: 112 }, 94, 13, 1));
	build(drawing, [
		["stone", rod({ x: 44, y: 44 }, { x: 104, y: 40 }, 20, 16)],
		["stone", rod({ x: 44, y: 86 }, { x: 104, y: 92 }, 20, 16)],
		["carved", rod({ x: 100, y: 40 }, { x: 164, y: 36 }, 17, 12)],
		["carved", rod({ x: 100, y: 92 }, { x: 156, y: 98 }, 17, 12)],
		["stone", ball({ x: 102, y: 40 }, 14, 16)],
		["stone", ball({ x: 102, y: 92 }, 14, 16)],
		["stone", rod({ x: 158, y: 24 }, { x: 172, y: 46 }, 13, 15)],
		["stone", rod({ x: 152, y: 88 }, { x: 160, y: 108 }, 13, 14)],
	]);
	for (let [x, y] of [
		[126, 38],
		[142, 37],
		[126, 95],
		[140, 97],
	] as const) {
		drawing.add(
			"stone",
			panel({ x, y: y - 13 }, 4, 27, (_, down) => 0.95 - down * 0.028),
			false,
		);
	}
	let skirt = plate(
		[
			{ x: 0, y: 30 },
			{ x: 22, y: 26 },
			{ x: 62, y: 20 },
			{ x: 66, y: 66 },
			{ x: 62, y: 112 },
			{ x: 22, y: 104 },
			{ x: 0, y: 98 },
		],
		0.7,
	);
	build(drawing, [
		[
			"carved",
			cut(
				worked(
					skirt,
					(x, y) =>
						(Math.floor((y + x * 0.04) / 14) % 2 === 0 ? 0.74 : 0.56) - Math.abs(y - 58) * 0.004,
				),
			),
		],
	]);
	for (let strip = 0; strip < 6; strip++) {
		drawing.add("stone", ball({ x: 57, y: 29 + strip * 14.5 }, 3.4), false);
	}
	drawing.add("stone", cut(panel({ x: 8, y: 28 }, 16, 76, (x) => 0.9 - x * 0.03)));
	overgrow(drawing, [
		[70, 34, 16],
		[118, 100, 13],
		[36, 92, 12],
		[166, 34, 10],
	]);
	scatter(drawing, [
		[8, 116, 8],
		[22, 120, 5],
		[7, 22, 5],
		[176, 104, 8],
		[182, 114, 5],
	]);
	return drawing;
}

/** Draws the dust and the small stones the floor got when it fell. */
function drawDust(): Sculpture {
	let drawing = new Sculpture(4, 6, MATERIALS);
	scatter(drawing, [
		[30, 30, 6],
		[90, 22, 4],
		[104, 60, 5],
		[20, 150, 5],
		[74, 166, 7],
		[98, 150, 4],
		[46, 176, 4],
		[58, 14, 4],
	]);
	drawing.add(
		"carved",
		(x, y) => (isCracked(x, y, 7, 33) || isCracked(x, y - 96, 8, 41) ? 0.1 : null),
		false,
	);
	return drawing;
}

/** The colossus, broken in two. */
export const COLOSSUS: Scenery = {
	flat: [{ name: "dust", column: 8, row: 4, columns: 4, rows: 6, draw: drawDust }],
	stands: [
		{ name: "chest", column: 3, row: 4, columns: 6, rows: 4, draw: drawChest },
		{ name: "legs", column: 11, row: 4, columns: 6, rows: 4, draw: drawLegs },
	],
	lamps: [],
};
