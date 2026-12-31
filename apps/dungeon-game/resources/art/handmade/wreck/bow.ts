/**
 * The front half of the ship.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, disc, panel, plate, rod, worked } from "../sculpture";

import { MATERIALS, planked } from "./parts";

/** Draws the front half of the hull, leaning on the wall with its bow up. */
export function drawBow(): Bitmap {
	let drawing = new Sculpture(7, 5, MATERIALS);
	drawing.shade(disc({ x: 120, y: 146 }, 108, 13, 1));
	drawing.add("wood", rod({ x: 60, y: 44 }, { x: 4, y: 12 }, 7, 3.5));
	drawing.add("wood", rod({ x: 150, y: 70 }, { x: 158, y: 5 }, 9, 8));
	for (let y of [20, 32]) drawing.add("trim", panel({ x: 145, y }, 21, 4, 0.7));
	drawing.add(
		"wood",
		plate(
			[
				{ x: 40, y: 46 },
				{ x: 224, y: 54 },
				{ x: 224, y: 68 },
				{ x: 46, y: 60 },
			],
			0.35,
		),
	);
	let hull = plate(
		[
			{ x: 34, y: 44 },
			{ x: 62, y: 52 },
			{ x: 224, y: 66 },
			{ x: 224, y: 152 },
			{ x: 116, y: 152 },
			{ x: 84, y: 140 },
			{ x: 58, y: 108 },
			{ x: 44, y: 76 },
		],
		(x, y) => 0.8 - (y - 50) * 0.0052 - Math.max(0, 70 - x) * 0.004,
	);
	drawing.add("wood", planked(hull, 13, 0.08));
	let line =
		(from: number, thick: number): Relief =>
		(x, y) => {
			let off = y - from - x * 0.08;
			return x < 38 || off < 0 || off >= thick || hull(x, y) === null
				? null
				: 0.95 - (off / thick) * 0.55;
		};
	drawing.add("trim", line(46, 9));
	drawing.add("trim", line(76, 5));
	for (let x of [76, 100, 124, 180, 204]) {
		drawing.add("wood", rod({ x, y: 54 + x * 0.05 }, { x, y: 32 + x * 0.08 }, 3.6));
	}
	drawing.add("wood", rod({ x: 58, y: 38 }, { x: 134, y: 42 }, 4));
	drawing.add("wood", rod({ x: 172, y: 47 }, { x: 224, y: 50 }, 4));
	let bite = (x: number, y: number) =>
		1 + (grain(Math.floor(Math.atan2(y - 112, x - 158) * 4), 2, 9) - 0.5) * 0.5;
	drawing.add("dark", (x, y) =>
		Math.hypot((x - 158) / 36, (y - 112) / 27) < bite(x, y) ? 0.5 : null,
	);
	for (let [x, lean] of [
		[136, -3],
		[154, 2],
		[174, 5],
	] as const) {
		drawing.add(
			"wood",
			worked(rod({ x, y: 88 }, { x: x + lean, y: 136 }, 3.5), (_x, _y, light) => light * 0.62),
		);
	}
	drawing.add("trim", ball({ x: 38, y: 50 }, 11, 12));
	drawing.add("trim", rod({ x: 32, y: 54 }, { x: 22, y: 38 }, 5, 3));
	drawing.add("dark", disc({ x: 96, y: 82 }, 8, 8, 0.5));
	drawing.add(
		"trim",
		worked(disc({ x: 96, y: 82 }, 11, 11, 0.8), (x, y) =>
			Math.hypot(x - 96, y - 82) > 7 ? 0.8 : 0.05,
		),
	);
	drawing.add("dark", disc({ x: 96, y: 82 }, 7, 7, 0.6), false);
	for (let [x, y, size] of [
		[88, 136, 7],
		[100, 144, 9],
		[114, 147, 7],
		[206, 142, 8],
		[218, 136, 6],
	] as const) {
		drawing.add("coral", ball({ x, y }, size, size * 0.8));
		drawing.add("coral", rod({ x, y }, { x: x + 3, y: y - size * 1.7 }, 3, 2));
	}
	return drawing.bitmap();
}
