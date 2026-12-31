/**
 * The engine of the train.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { Sculpture, ball, disc, panel, plate, rod, turned } from "../sculpture";

import { MATERIALS, addWheel, worn } from "./parts";

/** How far the engine leans, and around which point. */
export const LEAN = { x: 128, y: 118, degrees: -5 } as const;

/** Draws the engine, which came to rest against the corner with its front down. */
export function drawEngine(): Bitmap {
	let drawing = new Sculpture(8, 4, MATERIALS);
	let add = (material: keyof typeof MATERIALS, relief: Relief, hasOutline = true) =>
		drawing.add(material, turned(relief, LEAN, LEAN.degrees), hasOutline);
	add(
		"wood",
		panel({ x: 34, y: 92 }, 206, 10, (_, y) => 0.6 - y * 0.04),
	);
	add(
		"red",
		panel({ x: 26, y: 86 }, 216, 9, (_, y) => (y < 3 ? 0.85 : 0.5)),
	);
	add("iron", worn(rod({ x: 58, y: 24 }, { x: 58, y: 48 }, 8, 7), 3));
	add(
		"iron",
		worn(
			plate(
				[
					{ x: 45, y: 11 },
					{ x: 71, y: 11 },
					{ x: 66, y: 27 },
					{ x: 50, y: 27 },
				],
				(x) => 0.75 - Math.abs(x - 54) * 0.025,
			),
			4,
		),
	);
	add("dark", disc({ x: 58, y: 12 }, 11, 3, 0.4));
	add("brass", ball({ x: 104, y: 40 }, 13, 15));
	add(
		"brass",
		panel({ x: 90, y: 43 }, 28, 6, (x) => 0.9 - Math.abs(x - 10) * 0.03),
	);
	add("iron", worn(rod({ x: 34, y: 66 }, { x: 178, y: 66 }, 25), 5));
	for (let x of [70, 100, 130, 158]) {
		add(
			"brass",
			panel({ x, y: 42 }, 5, 49, (_, y) => 0.95 - (y / 49) * 0.85),
			false,
		);
	}
	for (let x of [48, 52]) add("dark", panel({ x, y: 43 }, 1, 47, 0.5), false);
	for (let bolt = 0; bolt < 6; bolt++) {
		add("iron", ball({ x: 41, y: 48 + bolt * 7 }, 2), false);
	}
	add("iron", ball({ x: 33, y: 66 }, 10, 24));
	add("brass", ball({ x: 30, y: 66 }, 5, 7));
	add("brass", ball({ x: 34, y: 36 }, 8, 8));
	add("dark", disc({ x: 32, y: 36 }, 5, 5, 0.5), false);
	add("iron", rod({ x: 74, y: 56 }, { x: 178, y: 56 }, 2));
	add(
		"red",
		worn(
			panel({ x: 172, y: 24 }, 62, 68, (x, y) => (x < 4 ? 0.8 : 0.62 - y * 0.003)),
			6,
		),
	);
	add("dark", panel({ x: 182, y: 34 }, 19, 21, 0.5));
	add("dark", panel({ x: 207, y: 34 }, 19, 21, 0.5));
	for (let x of [184, 209]) add("ore", rod({ x, y: 51 }, { x: x + 10, y: 37 }, 1.3), false);
	add("brass", panel({ x: 178, y: 62 }, 50, 2, 0.8), false);
	add("brass", panel({ x: 178, y: 84 }, 50, 2, 0.7), false);
	add(
		"red",
		plate(
			[
				{ x: 164, y: 24 },
				{ x: 172, y: 13 },
				{ x: 234, y: 13 },
				{ x: 242, y: 24 },
			],
			(_, y) => 1.1 - (y - 12) * 0.05,
		),
	);
	add(
		"iron",
		plate(
			[
				{ x: 30, y: 92 },
				{ x: 44, y: 92 },
				{ x: 44, y: 118 },
				{ x: 10, y: 118 },
			],
			(x) => (Math.floor(x / 5) % 2 === 0 ? 0.7 : 0.25),
		),
	);
	addWheel(drawing, 60, 108, 11);
	for (let x of [96, 136, 176]) addWheel(drawing, x, 103, 17);
	addWheel(drawing, 218, 107, 12);
	add("iron", rod({ x: 92, y: 109 }, { x: 180, y: 109 }, 3));
	drawing.shade(disc({ x: 130, y: 116 }, 124, 12, 1));
	return drawing.bitmap();
}
