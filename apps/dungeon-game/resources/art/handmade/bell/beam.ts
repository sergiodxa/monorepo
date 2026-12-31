/**
 * The beam the bell hung from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { grain } from "../../sketch";
import { Sculpture, disc, isCracked, plate, rod, worked } from "../sculpture";

import { MATERIALS } from "./parts";

/** Draws the beam with its chain, over the stones of the tower. */
export function drawBeam(): Bitmap {
	let drawing = new Sculpture(4, 3, MATERIALS);
	drawing.shade(disc({ x: 62, y: 82 }, 62, 12, 1));
	for (let [x, y, wide, high] of [
		[2, 40, 40, 24],
		[44, 30, 38, 22],
		[80, 46, 40, 24],
		[22, 60, 44, 26],
		[70, 66, 42, 24],
	] as const) {
		let corners = [
			{ x, y: y + 3 },
			{ x: x + wide - 4, y },
			{ x: x + wide, y: y + high - 2 },
			{ x: x + 3, y: y + high },
		];
		drawing.add(
			"stone",
			plate(
				corners,
				(px, py) =>
					(py < y + high * 0.42 ? 0.85 : 0.42) -
					(grain(px >> 1, py >> 1, 8) > 0.92 ? 0.15 : 0) -
					(isCracked(px, py, 10, 29) ? 0.2 : 0),
			),
		);
	}
	let beam = rod({ x: 6, y: 30 }, { x: 120, y: 66 }, 11);
	drawing.add(
		"wood",
		worked(beam, (x, y, light) => light - (Math.floor(y - x * 0.32) % 6 === 0 ? 0.2 : 0)),
	);
	for (let x of [34, 88])
		drawing.add("iron", rod({ x: x + 4, y: x * 0.32 + 14 }, { x: x - 3, y: x * 0.32 + 40 }, 5));
	for (let link = 0; link < 6; link++) {
		let at = { x: 62 + link * 6, y: 52 + link * 7 };
		let ring = disc(at, 6, 5, 0.75);
		drawing.add(
			"iron",
			worked(ring, (x, y, light) =>
				Math.hypot((x - at.x) / 6, (y - at.y) / 5) < 0.45 ? 0 : light - (y - at.y) * 0.05,
			),
		);
	}
	return drawing.bitmap();
}
