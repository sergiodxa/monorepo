/**
 * The crucible in its chains.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, disc, lightOn, plate, rod, worked } from "../sculpture";

import { MATERIALS } from "./parts";

/** A chain that goes up out of sight, by the column it hangs in, its foot and how it leans. */
function addChain(drawing: Sculpture, x: number, foot: number, lean: number): void {
	for (let link = 0; foot - link * 11 > -8; link++) {
		let at = { x: x + link * lean, y: foot - link * 11 };
		let isFront = link % 2 === 0;
		let ring = disc(at, isFront ? 6 : 3, 8, 0.7);
		drawing.add(
			"iron",
			worked(ring, (px, py, light) =>
				isFront && Math.hypot((px - at.x) / 6, (py - at.y) / 8) < 0.5
					? 0
					: light - (px - at.x) * 0.06 - Math.max(0, 40 - py) * 0.012,
			),
		);
	}
}

/** The surface of the melted metal, with its skin broken in lighter lines. */
function molten(x: number, y: number, wide: number, high: number): Relief {
	return worked(disc({ x, y }, wide, high, 0.8), (px, py) => {
		let flow = Math.sin(px * 0.12 + Math.sin(py * 0.4) * 1.5) + Math.sin(py * 0.7 + px * 0.05);
		return 0.78 + flow * 0.12 - (Math.hypot((px - x) / wide, (py - y) / high) > 0.88 ? 0.25 : 0);
	});
}

/** Draws the pot, its chains and what runs down its side. */
export function drawPot(): Bitmap {
	let drawing = new Sculpture(5, 5, MATERIALS);
	drawing.shade(disc({ x: 80, y: 144 }, 76, 15, 1));
	addChain(drawing, 20, 56, 0.6);
	addChain(drawing, 140, 56, -0.6);
	for (let x of [38, 80, 122])
		drawing.add(
			"iron",
			plate(
				[
					{ x: x - 11, y: 124 },
					{ x: x + 11, y: 124 },
					{ x: x + 7, y: 156 },
					{ x: x - 7, y: 156 },
				],
				(px) => 0.7 - (px - x) * 0.03,
			),
		);
	let body: Relief = (x, y) => {
		if (y < 58 || y > 146) return null;
		let down = (y - 58) / 88;
		let half = 70 * Math.sqrt(Math.max(0, 1 - Math.max(0, down - 0.25) ** 2 * 1.5));
		let across = (x - 80) / half;
		if (Math.abs(across) >= 1 || (y > 132 && Math.abs(across) > 1 - (y - 132) * 0.03)) return null;
		return lightOn(across, down * 0.75 - 0.2) - (grain(x >> 2, y >> 2, 19) > 0.9 ? 0.13 : 0);
	};
	drawing.add("iron", body);
	for (let [top, thick] of [
		[82, 9],
		[118, 7],
	] as const) {
		let bow = (x: number) => (1 - ((x - 80) / 72) ** 2) * 11;
		drawing.add("iron", (x, y) => {
			let off = y - top - bow(x);
			return body(x, y) === null || off < 0 || off >= thick
				? null
				: 0.95 - (off / thick) * 0.5 - Math.abs(x - 58) * 0.006;
		});
		for (let index = -3; index <= 3; index++) {
			let x = 80 + index * 19;
			drawing.add("iron", ball({ x, y: top + bow(x) + thick / 2 }, 2.6), false);
		}
	}
	drawing.add(
		"iron",
		worked(disc({ x: 80, y: 58 }, 75, 22, 0.8), (x, y) => 0.95 - (x + y - 70) * 0.004),
	);
	drawing.add("slag", disc({ x: 80, y: 58 }, 66, 17, 0.2));
	drawing.add("hot", molten(80, 61, 61, 13), false);
	drawing.add(
		"iron",
		plate(
			[
				{ x: 60, y: 70 },
				{ x: 100, y: 70 },
				{ x: 92, y: 90 },
				{ x: 68, y: 90 },
			],
			(_, y) => 0.8 - (y - 70) * 0.02,
		),
	);
	drawing.add(
		"hot",
		plate(
			[
				{ x: 70, y: 68 },
				{ x: 90, y: 68 },
				{ x: 86, y: 92 },
				{ x: 74, y: 92 },
			],
			(x) => 0.95 - Math.abs(x - 80) * 0.04,
		),
		false,
	);
	drawing.add("hot", rod({ x: 80, y: 90 }, { x: 81, y: 152 }, 4.5, 3));
	drawing.add("hot", molten(81, 151, 22, 6));
	return drawing.bitmap();
}
