/**
 * The bell that fell from its tower.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, disc, isCracked, lightOn, turned, worked } from "../sculpture";

import { MATERIALS } from "./parts";

/** How far the bell leans, and around which point. */
const LEAN = { x: 80, y: 78, degrees: 17 } as const;

/** Half the width of the bell at a height, from its crown to its lip. */
function widthAt(y: number): number {
	let down = (y - 20) / 82;
	if (down < 0 || down > 1) return 0;
	return 30 + 14 * down + 26 * down ** 5 + 8 * Math.min(1, down * 6);
}

/** Draws the bell. */
export function drawBell(): Bitmap {
	let drawing = new Sculpture(5, 4, MATERIALS);
	let lean = (relief: Relief) => turned(relief, LEAN, LEAN.degrees);
	drawing.shade(disc({ x: 80, y: 112 }, 78, 14, 1));
	drawing.add(
		"iron",
		lean(
			worked(ball({ x: 80, y: 12 }, 13, 12), (x, y, light) =>
				Math.hypot(x - 80, y - 12) < 6 ? 0 : light,
			),
		),
	);
	drawing.add("dark", lean(disc({ x: 80, y: 101 }, 76, 17, 0.4)));
	let body: Relief = (x, y) => {
		let half = widthAt(y);
		if (half === 0 || Math.abs(x - 80) >= half) return null;
		let across = (x - 80) / half;
		let patina = grain(x >> 2, y >> 3, 9) > 0.62 ? 0.16 : 0;
		return (
			lightOn(across * 0.98, -0.12 + ((y - 20) / 82) * 0.3) -
			patina -
			(isCracked(x, y, 13, 83) ? 0.2 : 0)
		);
	};
	let bowed =
		(relief: Relief): Relief =>
		(x, y) =>
			relief(x, y - (1 - ((x - 80) / 78) ** 2) * 13);
	let lipAt = (x: number) => 96 + Math.sqrt(Math.max(0, 1 - ((x - 80) / 78) ** 2)) * 13;
	let whole: Relief = (x, y) => {
		if (y > lipAt(x) || body(x, Math.min(y, 102)) === null) return null;
		return y > 102 ? 0.4 : body(x, y);
	};
	drawing.add("bronze", lean(whole));
	for (let [top, thick] of [
		[26, 3],
		[33, 3],
		[74, 3],
		[82, 5],
	] as const) {
		drawing.add(
			"bronze",
			lean(
				bowed((x, y) =>
					body(x, y) === null || y < top || y >= top + thick
						? null
						: (y - top < 1 ? 1 : 0.7) - Math.abs(x - 62) * 0.009,
				),
			),
			false,
		);
	}
	for (let index = -2; index <= 2; index++) {
		let x = 80 + index * 19;
		let down = 62 + (1 - (index / 3) ** 2) * 6;
		drawing.add("bronze", lean(ball({ x, y: down }, 6 - Math.abs(index) * 0.8, 9)));
		drawing.add("bronze", lean(ball({ x, y: down - 2 }, 2.4, 3)), false);
	}
	let crack: Relief = (x, y) => {
		let middle = 106 + Math.sin(y * 0.35) * 4 - (112 - y) * 0.16;
		return y > 54 &&
			y < 112 &&
			Math.abs(x - middle) < (y - 50) * 0.075 &&
			widthAt(Math.min(y, 102)) > x - 80
			? 0.2
			: null;
	};
	drawing.add("dark", lean(crack));
	for (let [x, y, size] of [
		[12, 112, 10],
		[30, 119, 8],
		[58, 121, 6],
		[140, 116, 11],
		[154, 108, 6],
		[118, 121, 7],
	] as const) {
		drawing.add(
			"stone",
			worked(
				ball({ x, y }, size, size * 0.7),
				(px, py, light) => light + (px - x + (py - y) * 2 < 0 ? 0.08 : -0.18),
			),
		);
	}
	return drawing.bitmap();
}
