/**
 * The wagon that turned over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { Sculpture, disc, isCracked, panel, plate, rod, turned, worked } from "../sculpture";

import { MATERIALS, addOre, addWheel } from "./parts";

/** Draws the wagon that turned over: its bottom, its axles and its four wheels up. */
export function drawTurned(): Bitmap {
	let drawing = new Sculpture(4, 3, MATERIALS);
	let around = { x: 64, y: 60 };
	let add = (material: keyof typeof MATERIALS, relief: Relief, hasOutline = true) =>
		drawing.add(material, turned(relief, around, -6), hasOutline);
	let back = plate(
		[
			{ x: 26, y: 34 },
			{ x: 102, y: 34 },
			{ x: 108, y: 58 },
			{ x: 20, y: 58 },
		],
		0.62,
	);
	add(
		"wood",
		worked(
			back,
			(x, y, light) =>
				light - (Math.floor(x) % 15 === 0 ? 0.32 : 0) - (isCracked(x, y, 4) ? 0.3 : 0),
		),
	);
	let front = plate(
		[
			{ x: 20, y: 58 },
			{ x: 108, y: 58 },
			{ x: 118, y: 88 },
			{ x: 10, y: 88 },
		],
		(_, y) => 0.45 - (y - 58) * 0.006,
	);
	add(
		"wood",
		worked(front, (_, y, light) => light - (y % 11 === 3 ? 0.2 : 0)),
	);
	add(
		"iron",
		panel({ x: 8, y: 84 }, 112, 7, (_, y) => 0.6 - y * 0.06),
	);
	for (let y of [39, 53]) add("iron", rod({ x: 22, y }, { x: 106, y }, 3));
	for (let [x, y] of [
		[26, 28],
		[102, 28],
		[22, 45],
		[106, 45],
	] as const)
		addWheel(drawing, x, y, 11, 0);
	addOre(drawing, [
		[120, 86, 7],
		[108, 90, 5],
	]);
	drawing.shade(disc({ x: 64, y: 88 }, 63, 7, 1));
	return drawing.bitmap();
}
