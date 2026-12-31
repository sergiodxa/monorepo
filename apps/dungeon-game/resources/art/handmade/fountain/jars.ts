/**
 * The jars somebody left to fill.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, disc, plate, rod, turned, worked } from "../sculpture";

import { addIcicles } from "./bowls";
import { MATERIALS } from "./parts";

/** Draws a jar by the middle of its body, turned some degrees. */
function addJar(drawing: Sculpture, x: number, y: number, size: number, degrees: number): void {
	let lay = (relief: Relief) => turned(relief, { x, y }, degrees);
	for (let side of [-1, 1]) {
		let handle = disc(
			{ x: x + side * size * 0.62, y: y - size * 0.95 },
			size * 0.34,
			size * 0.42,
			0.6,
		);
		drawing.add("clay", lay(handle));
		drawing.add(
			"dark",
			lay(disc({ x: x + side * size * 0.62, y: y - size * 0.95 }, size * 0.14, size * 0.2, 0.5)),
			false,
		);
	}
	drawing.add(
		"clay",
		lay(rod({ x, y: y - size * 1.5 }, { x, y: y - size * 0.6 }, size * 0.36, size * 0.5)),
	);
	let body = ball({ x, y }, size * 0.86, size * 1.12);
	drawing.add(
		"clay",
		lay(
			worked(body, (_, py, light) => {
				let band = (py - y) / size;
				return (
					light - (band > -0.35 && band < -0.2 ? 0.28 : 0) - (band > 0.1 && band < 0.2 ? 0.28 : 0)
				);
			}),
		),
	);
	drawing.add("clay", lay(disc({ x, y: y - size * 1.5 }, size * 0.52, size * 0.2, 0.9)));
	drawing.add("dark", lay(disc({ x, y: y - size * 1.5 }, size * 0.34, size * 0.11, 0.3)), false);
}

/** Draws the jars in their block of ice. */
export function drawJars(): Bitmap {
	let drawing = new Sculpture(4, 3, MATERIALS);
	drawing.shade(disc({ x: 64, y: 84 }, 63, 11, 1));
	addJar(drawing, 34, 54, 22, -8);
	addJar(drawing, 84, 60, 20, 58);
	let block: Relief = (x, y) => {
		let top = 66 + Math.sin(x * 0.11) * 5 + grain(x >> 3, 2, 35) * 6;
		if (x < 3 || x > 125 || y < top || y > 92) return null;
		return (
			(y - top < 5 ? 0.95 : 0.5 - (y - top) * 0.006) + (grain((x + y) >> 2, 3, 36) > 0.8 ? 0.2 : 0)
		);
	};
	drawing.add("ice", block);
	addIcicles(drawing, [[114, 40, 30, 0.9]]);
	for (let [x, high, half] of [
		[8, 30, 8],
		[58, 26, 7],
		[116, 36, 10],
		[103, 22, 7],
	] as const) {
		drawing.add(
			"ice",
			plate(
				[
					{ x: x - half, y: 88 },
					{ x: x - 1, y: 88 - high },
					{ x: x + half, y: 88 },
				],
				(px) => (px < x ? 0.95 : 0.45),
			),
		);
	}
	return drawing.bitmap();
}
