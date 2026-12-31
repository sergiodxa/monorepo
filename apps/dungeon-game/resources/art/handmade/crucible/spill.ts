/**
 * The metal that went over the edge long ago.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture } from "../sculpture";

import { MATERIALS } from "./parts";

/** Draws what was spilled and went cold long ago, black and cracked. */
export function drawSpill(): Bitmap {
	let drawing = new Sculpture(9, 5, MATERIALS);
	let pool: Relief = (x, y) => {
		let far = Math.hypot((x - 92) / 84, (y - 44) / 40);
		let arm = Math.hypot((x - 200) / 80, (y - 98) / 34);
		let near = Math.min(far, arm) + (grain(x >> 3, y >> 3, 27) - 0.5) * 0.16;
		return near >= 1 ? null : 0.62 - near * 0.2 + (grain(x >> 2, y >> 2, 28) - 0.5) * 0.24;
	};
	drawing.add("slag", pool);
	drawing.add(
		"slag",
		(x, y) => {
			let line = Math.abs(
				Math.sin(x * 0.07 + Math.sin(y * 0.11) * 1.7) + Math.cos(y * 0.1 + x * 0.03),
			);
			return line > 0.09 || pool(x, y) === null ? null : 0.05;
		},
		false,
	);
	return drawing.bitmap();
}
