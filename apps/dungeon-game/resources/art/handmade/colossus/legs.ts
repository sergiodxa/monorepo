/**
 * The lower half of the colossus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { Sculpture, ball, disc, panel, plate, rod, worked } from "../sculpture";

import { MATERIALS, breakAt, build, overgrow, scatter } from "./parts";

/** Draws the skirt of its armor, its legs and its feet. */
export function drawLegs(): Bitmap {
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
	return drawing.bitmap();
}
