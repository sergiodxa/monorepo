/**
 * The stone of the colossus, with what the years left on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material, Relief } from "../sculpture";

import { grain } from "../../sketch";
import { Sculpture, ball, isCracked, worked } from "../sculpture";

/** What the colossus is made of, and what grew on it. */
export const MATERIALS = {
	stone: ["#2b2d3a", "#474b58", "#686d76", "#8d9292", "#b3b5aa", "#d8d8c6"],
	carved: ["#22242f", "#383b48", "#545864", "#747a80", "#989c98", "#c0c2b4"],
	moss: ["#16301f", "#23482a", "#366535", "#528540", "#78a650", "#a8ca6c"],
} as const satisfies Record<string, Material>;

/** How deep the statue is, in pixels of its near side. */
const DEPTH = 9;

/** Stone with the cracks and the pits of a long time. */
export function aged(relief: Relief, salt: number): Relief {
	return worked(relief, (x, y, light) => {
		let pit = grain(x >> 1, y >> 1, salt) > 0.95 ? 0.16 : 0;
		return light * 0.92 - pit - (isCracked(x, y, salt, 39) ? 0.38 : 0);
	});
}

/** Puts some shapes of stone together with the near side of all of them under the first. */
export function build(
	drawing: Sculpture,
	shapes: ReadonlyArray<readonly ["carved" | "stone", Relief]>,
): void {
	for (let [, relief] of shapes) {
		drawing.add("stone", (x, y) => (relief(x, y - DEPTH) === null ? null : 0.12));
	}
	for (let [index, [material, relief]] of shapes.entries()) {
		drawing.add(material, aged(relief, index + 11));
	}
}

/** Leaves moss over the stone, thicker at the middle of each patch. */
export function overgrow(
	drawing: Sculpture,
	patches: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [cx, cy, size] of patches) {
		let patch = ball({ x: cx, y: cy }, size, size * 0.6);
		drawing.add(
			"moss",
			(x, y) => {
				let light = patch(x, y);
				let far = Math.hypot((x - cx) / size, (y - cy) / size / 0.6);
				return light === null || grain(x >> 1, y >> 1, 31) < far * far * 0.9 ? null : light * 0.9;
			},
			false,
		);
	}
}

/** Leaves broken stones by the middle and the size of each. */
export function scatter(
	drawing: Sculpture,
	stones: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [x, y, size] of stones) {
		let stone = ball({ x, y }, size, size * 0.75);
		drawing.add(
			"stone",
			worked(stone, (px, py, light) => light + (px - x + (py - y) * 2 < 0 ? 0.1 : -0.18)),
		);
	}
}

/** How far to the right the stone is broken at a height, so both halves have the same ragged edge. */
export function breakAt(y: number): number {
	return (grain(y >> 3, 2, 21) - 0.5) * 16 + (grain(y >> 1, 4, 22) - 0.5) * 4;
}
