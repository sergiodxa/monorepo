/**
 * The floor the bell broke.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { grain } from "../../sketch";
import { Sculpture, ball, rod } from "../sculpture";

import { MATERIALS } from "./parts";

/** Draws the floor the bell broke: cracks that go out from it. */
export function drawCracks(): Bitmap {
	let drawing = new Sculpture(9, 5, MATERIALS);
	let from = { x: 206, y: 132 };
	for (let index = 0; index < 8; index++) {
		let angle = Math.PI * (0.92 + index * 0.14);
		let at = from;
		for (let step = 0; step < 6; step++) {
			let turn = angle + (grain(index, step, 25) - 0.5) * 1.1;
			let next = { x: at.x + Math.cos(turn) * 26, y: at.y + Math.sin(turn) * 17 };
			drawing.add("dark", rod(at, next, 2.4 - step * 0.35, 2 - step * 0.33), false);
			at = next;
		}
	}
	for (let [x, y, size] of [
		[40, 50, 6],
		[96, 92, 5],
		[150, 40, 5],
		[120, 128, 6],
	] as const) {
		drawing.add("stone", ball({ x, y }, size, size * 0.7));
	}
	return drawing.bitmap();
}
