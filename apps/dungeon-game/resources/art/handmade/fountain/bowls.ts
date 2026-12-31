/**
 * The fountain, frozen while it ran.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Relief } from "../sculpture";

import { Sculpture, ball, disc, isCracked, lightOn, plate, rod, worked } from "../sculpture";

import { MATERIALS, frozen } from "./parts";

/** A bowl by the middle of its mouth: its side, its rim and the ice in it. */
function addBowl(
	drawing: Sculpture,
	{ deep, high, wide, x, y }: { x: number; y: number; wide: number; high: number; deep: number },
): void {
	let side: Relief = (px, py) => {
		let across = (px - x) / wide;
		let down = (py - y) / (deep + high * Math.sqrt(Math.max(0, 1 - across * across)) * 0.8);
		if (Math.abs(across) >= 1 || down < 0 || down >= 1) return null;
		return lightOn(across, down * 0.9 - 0.25) - (isCracked(px, py, 23, 53) ? 0.25 : 0);
	};
	drawing.add("marble", side);
	drawing.add(
		"marble",
		worked(disc({ x, y }, wide + 3, high + 2, 0.9), (px) => 1 - (px - x + wide) * 0.003),
	);
	drawing.add(
		"ice",
		worked(
			disc({ x, y: y + 1 }, wide - 6, high - 3, 0.6),
			(px, py) => 0.55 + Math.sin(px * 0.16 + py * 0.5) * 0.14,
		),
	);
}

/** Leaves icicles under an edge, by where each hangs, how long and how thick it is. */
export function addIcicles(
	drawing: Sculpture,
	icicles: ReadonlyArray<readonly [number, number, number, number]>,
): void {
	for (let [x, y, long, thick] of icicles) {
		drawing.add("ice", frozen(rod({ x, y }, { x, y: y + long }, thick, 0.8)));
	}
}

/** An arc of water, as a string of points from where it comes out to where it falls. */
function addJet(
	drawing: Sculpture,
	from: { x: number; y: number },
	to: { x: number; y: number },
	rise: number,
): void {
	let jet: Relief = (x, y) => {
		let along = (x - from.x) / (to.x - from.x);
		if (along < 0 || along > 1) return null;
		let middle = from.y + (to.y - from.y) * along * along - rise * 4 * along * (1 - along);
		let thick = 3.4 + along * 3 + along ** 6 * 5;
		let off = (y - middle) / (thick * (1 + along * 1.6));
		return Math.abs(off) >= 1 ? null : lightOn(-0.2, off);
	};
	drawing.add("ice", frozen(jet));
}

/** Draws the fountain with its three bowls. */
export function drawFountain(): Bitmap {
	let drawing = new Sculpture(5, 5, MATERIALS);
	drawing.shade(disc({ x: 80, y: 142 }, 79, 16, 1));
	addBowl(drawing, { x: 80, y: 112, wide: 73, high: 20, deep: 22 });
	drawing.add("marble", rod({ x: 80, y: 74 }, { x: 80, y: 114 }, 9, 14));
	drawing.add(
		"ice",
		frozen(
			plate(
				[
					{ x: 52, y: 118 },
					{ x: 60, y: 82 },
					{ x: 68, y: 108 },
					{ x: 80, y: 90 },
					{ x: 90, y: 110 },
					{ x: 101, y: 80 },
					{ x: 110, y: 118 },
					{ x: 80, y: 126 },
				],
				(x) => 0.8 - Math.abs(x - 72) * 0.012,
			),
		),
	);
	addBowl(drawing, { x: 80, y: 68, wide: 43, high: 12, deep: 11 });
	addIcicles(drawing, [
		[42, 76, 24, 4],
		[51, 82, 15, 3],
		[62, 86, 26, 4],
		[98, 86, 20, 4],
		[109, 82, 29, 4],
		[118, 76, 14, 3],
	]);
	drawing.add("marble", rod({ x: 80, y: 38 }, { x: 80, y: 68 }, 6, 9));
	addBowl(drawing, { x: 80, y: 38, wide: 21, high: 7, deep: 6 });
	addIcicles(drawing, [
		[63, 42, 15, 3],
		[72, 47, 10, 2.5],
		[90, 47, 13, 3],
		[98, 42, 10, 2.5],
	]);
	for (let side of [-1, 1]) {
		addJet(drawing, { x: 80 + side * 3, y: 26 }, { x: 80 + side * 36, y: 64 }, 10);
		addJet(drawing, { x: 80 + side * 14, y: 40 }, { x: 80 + side * 62, y: 108 }, 6);
	}
	drawing.add("ice", frozen(rod({ x: 80, y: 6 }, { x: 80, y: 36 }, 3, 6)));
	drawing.add("ice", frozen(ball({ x: 80, y: 8 }, 7, 6)));
	addIcicles(drawing, [
		[20, 128, 16, 4],
		[34, 138, 14, 4],
		[58, 146, 9, 3],
		[104, 146, 10, 3],
		[128, 138, 16, 4],
		[142, 128, 12, 3],
	]);
	return drawing.bitmap();
}
