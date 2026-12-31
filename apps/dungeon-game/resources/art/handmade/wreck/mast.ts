/**
 * The mast of the ship.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sculpture, ball, disc, plate, rod, worked } from "../sculpture";

import { MATERIALS, planked } from "./parts";

/** Draws the mast on the floor, with its yard, its ropes and the sail over it. */
export function drawMast(): Bitmap {
	let drawing = new Sculpture(7, 3, MATERIALS);
	drawing.shade(disc({ x: 112, y: 80 }, 110, 14, 1));
	drawing.add("wood", planked(rod({ x: 4, y: 74 }, { x: 214, y: 50 }, 12, 9), 5, -0.11));
	for (let along of [0.18, 0.5, 0.84]) {
		let [x, y] = [4 + 210 * along, 74 - 24 * along];
		drawing.add("trim", rod({ x: x - 1, y: y - 12 }, { x: x + 1, y: y + 12 }, 4));
	}
	drawing.add("wood", rod({ x: 66, y: 22 }, { x: 96, y: 92 }, 6, 5));
	let sail = plate(
		[
			{ x: 70, y: 28 },
			{ x: 122, y: 20 },
			{ x: 166, y: 34 },
			{ x: 184, y: 62 },
			{ x: 160, y: 66 },
			{ x: 172, y: 88 },
			{ x: 136, y: 80 },
			{ x: 122, y: 93 },
			{ x: 98, y: 90 },
		],
		(x, y) => 0.72 + Math.sin(x * 0.12 + y * 0.09) * 0.22,
	);
	drawing.add(
		"sail",
		worked(sail, (x, y, light) => light - (Math.floor(x * 0.5 + y) % 22 === 0 ? 0.2 : 0)),
	);
	drawing.add("dark", disc({ x: 138, y: 54 }, 9, 6, 0.5));
	for (let [x, y] of [
		[32, 60],
		[44, 84],
	] as const) {
		drawing.add(
			"trim",
			worked(disc({ x, y }, 11, 7, 0.7), (px, py) =>
				(Math.hypot((px - x) / 11, (py - y) / 7) * 5) % 2 < 1 ? 0.65 : 0.25,
			),
		);
	}
	drawing.add("coral", ball({ x: 204, y: 74 }, 8, 6));
	drawing.add("coral", rod({ x: 204, y: 74 }, { x: 210, y: 60 }, 3, 2));
	return drawing.bitmap();
}
