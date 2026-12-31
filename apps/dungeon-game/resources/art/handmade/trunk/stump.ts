/**
 * The stump of the tree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { grain } from "../../sketch";
import { Sculpture, disc, lightOn, plate, rod } from "../sculpture";

import { MATERIALS, addMoss, addShelves, barked, rings } from "./parts";

/** Draws the stump, with the splinters of where it broke. */
export function drawStump(): Bitmap {
	let drawing = new Sculpture(5, 4, MATERIALS);
	drawing.shade(disc({ x: 80, y: 108 }, 79, 17, 1));
	for (let [x, y, thick] of [
		[10, 106, 10],
		[38, 119, 12],
		[92, 121, 12],
		[150, 108, 11],
		[128, 118, 10],
	] as const) {
		drawing.add("bark", barked(rod({ x: 80, y: 88 }, { x, y }, 22, thick * 0.5), true));
	}
	let trunk = plate(
		[
			{ x: 24, y: 38 },
			{ x: 136, y: 38 },
			{ x: 142, y: 92 },
			{ x: 150, y: 106 },
			{ x: 118, y: 100 },
			{ x: 98, y: 112 },
			{ x: 72, y: 104 },
			{ x: 46, y: 112 },
			{ x: 34, y: 100 },
			{ x: 10, y: 106 },
			{ x: 18, y: 92 },
		],
		(x) => lightOn((x - 80) / 72, -0.1),
	);
	drawing.add("bark", barked(trunk, false));
	let ragged = (px: number) => 11 + Math.abs(Math.sin(px * 0.23) * 13) + grain(px >> 2, 1, 8) * 9;
	drawing.add("bark", (x, y) =>
		x < 24 || x > 136 || y < ragged(x) || y > 42 ? null : 0.42 + Math.sin(x * 0.8) * 0.12,
	);
	drawing.add("heart", rings(80, 42, 54, 17));
	for (let [x, high] of [
		[44, 26],
		[58, 14],
		[101, 20],
		[118, 30],
	] as const) {
		drawing.add(
			"heart",
			plate(
				[
					{ x: x - 7, y: 48 },
					{ x: x - 1, y: 46 - high },
					{ x: x + 7, y: 50 },
				],
				(px) => (px < x ? 0.9 : 0.5),
			),
		);
	}
	drawing.add("dark", disc({ x: 80, y: 44 }, 17, 6, 0.5));
	addMoss(drawing, [
		[32, 70, 14, 20],
		[128, 90, 17, 13],
		[60, 102, 18, 8],
		[22, 100, 13, 7],
	]);
	addShelves(drawing, [
		[112, 62, 12],
		[120, 73, 10],
		[108, 82, 8],
	]);
	return drawing.bitmap();
}
