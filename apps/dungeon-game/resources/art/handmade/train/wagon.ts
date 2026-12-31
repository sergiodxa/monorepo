/**
 * The wagon that stayed on its wheels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, disc, panel, plate, turned, worked } from "../sculpture";

import { MATERIALS, addOre, addWheel, worn } from "./parts";

/** Draws the wagon that is still on its wheels, crooked, over the ore that fell out of it. */
export function drawWagon(): Bitmap {
	let drawing = new Sculpture(4, 3, MATERIALS);
	let around = { x: 64, y: 70 };
	let add = (material: keyof typeof MATERIALS, relief: Relief, hasOutline = true) =>
		drawing.add(material, turned(relief, around, 7), hasOutline);
	addOre(drawing, [
		[36, 27, 11],
		[54, 21, 12],
		[74, 20, 11],
		[91, 26, 10],
		[64, 28, 12],
	]);
	let side = plate(
		[
			{ x: 14, y: 28 },
			{ x: 114, y: 28 },
			{ x: 102, y: 74 },
			{ x: 26, y: 74 },
		],
		(_, y) => 0.72 - (y - 28) * 0.007,
	);
	add(
		"wood",
		worked(
			side,
			(x, y, light) =>
				light - (y % 12 === 4 ? 0.3 : 0) - grain(x >> 3, Math.floor(y / 12), 9) * 0.14,
		),
	);
	add(
		"iron",
		worn(
			plate(
				[
					{ x: 10, y: 24 },
					{ x: 118, y: 24 },
					{ x: 117, y: 32 },
					{ x: 11, y: 32 },
				],
				(_, y) => 1.05 - (y - 24) * 0.08,
			),
			8,
		),
	);
	for (let x of [34, 88]) {
		add(
			"iron",
			panel({ x, y: 30 }, 7, 45, (across) => 0.78 - across * 0.07),
		);
		for (let y of [38, 52, 66]) add("iron", ball({ x: x + 3.5, y }, 2), false);
	}
	add("iron", panel({ x: 22, y: 73 }, 84, 6, 0.42));
	for (let x of [40, 88]) addWheel(drawing, x, 80, 12, 0);
	addOre(drawing, [
		[14, 86, 8],
		[118, 84, 7],
		[64, 89, 5],
	]);
	drawing.shade(disc({ x: 64, y: 86 }, 62, 9, 1));
	return drawing.bitmap();
}
