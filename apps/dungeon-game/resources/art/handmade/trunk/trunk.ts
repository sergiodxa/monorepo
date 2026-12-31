/**
 * The trunk of the tree, on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { grain } from "../../sketch";
import { Sculpture, disc, rod, worked } from "../sculpture";

import { MATERIALS, addMoss, addShelves, barked, rings } from "./parts";

/** Draws the trunk on the floor, open at the end where it broke. */
export function drawTrunk(): Bitmap {
	let drawing = new Sculpture(8, 4, MATERIALS);
	drawing.shade(disc({ x: 134, y: 114 }, 122, 13, 1));
	drawing.add("bark", barked(rod({ x: 196, y: 40 }, { x: 214, y: 9 }, 12, 7), false));
	drawing.add("heart", rings(214, 10, 8, 4));
	let log = rod({ x: 40, y: 72 }, { x: 256, y: 68 }, 47, 41);
	drawing.add("bark", barked(log, true));
	drawing.add("bark", barked(rod({ x: 130, y: 92 }, { x: 118, y: 119 }, 11, 7), false));
	drawing.add("heart", rings(118, 118, 8, 5));
	let mouth = { x: 38, y: 72 };
	let edge = (x: number, y: number) =>
		1 + (grain(Math.floor(Math.atan2(y - mouth.y, x - mouth.x) * 5), 3, 9) - 0.5) * 0.2;
	drawing.add("heart", (x, y) =>
		Math.hypot((x - mouth.x) / 26, (y - mouth.y) / 48) < edge(x, y)
			? rings(mouth.x, mouth.y, 34, 62)(x, y)
			: null,
	);
	drawing.add(
		"dark",
		worked(disc({ x: 40, y: 74 }, 15, 32, 0.4), (x) => 0.9 - (x - 25) * 0.03),
	);
	addMoss(drawing, [
		[96, 32, 34, 12],
		[166, 30, 30, 11],
		[226, 34, 26, 13],
		[130, 44, 20, 8],
		[74, 108, 20, 8],
		[200, 104, 24, 8],
	]);
	addShelves(drawing, [
		[150, 76, 13],
		[163, 86, 11],
		[148, 94, 9],
		[222, 82, 11],
		[212, 91, 8],
	]);
	return drawing.bitmap();
}
