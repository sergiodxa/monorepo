/**
 * The upper half of the colossus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { Sculpture, ball, disc, panel, plate, rod, turned, worked } from "../sculpture";

import { MATERIALS, aged, breakAt, build, overgrow, scatter } from "./parts";

/** Draws the head, the chest and the arms. */
export function drawChest(): Bitmap {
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
	return drawing.bitmap();
}
