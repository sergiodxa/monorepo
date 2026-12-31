/**
 * The ingots by the crucible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sculpture, disc, panel, plate } from "../sculpture";

import { MATERIALS } from "./parts";

/** One ingot by its upper left corner, hot or cold. */
function addIngot(drawing: Sculpture, x: number, y: number, isHot: boolean): void {
	let material = isHot ? "hot" : "ingot";
	drawing.add(
		material,
		plate(
			[
				{ x: x + 5, y },
				{ x: x + 39, y },
				{ x: x + 44, y: y + 9 },
				{ x, y: y + 9 },
			],
			0.9,
		),
	);
	drawing.add(
		material,
		panel({ x, y: y + 9 }, 45, 12, (across, down) => 0.62 - down * 0.02 - across * 0.004),
	);
	drawing.add(material, panel({ x: x + 12, y: y + 13 }, 21, 3, 0.3), false);
}

/** Draws the ingots, one row over another, the last ones still hot. */
export function drawIngots(): Bitmap {
	let drawing = new Sculpture(6, 3, MATERIALS);
	drawing.shade(disc({ x: 96, y: 84 }, 95, 11, 1));
	for (let [y, first, count, hot] of [
		[68, 3, 4, -1],
		[50, 24, 3, 2],
		[32, 46, 2, 0],
	] as const) {
		for (let index = 0; index < count; index++)
			addIngot(drawing, first + index * 47, y, index === hot);
	}
	return drawing.bitmap();
}
