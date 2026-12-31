/**
 * The dummy of the yard, which leans when it is hit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/**
 * How far to the right the dummy leans in each of its drawings: still, hit toward the right and coming
 * back from there, and the same two toward the left. Each side is drawn, so its light stays in place.
 */
const DUMMY_LEANS = [0, 7, -3, -7, 3] as const;

/** How many drawings the dummy has. */
export const DUMMY_FRAMES = DUMMY_LEANS.length;

/** The drawings of the dummy when it is hit and when it comes back, by where the blow pushes it. */
const SWAYS = { right: [1, 2], left: [3, 4], along: [4, 2] } as const;

/**
 * The drawing of the dummy at a moment: 0 still, 1 just hit and 2 coming back. It leans away from a blow
 * from the side, and only shakes with one from above or below.
 */
export function dummyFrame(moment: 0 | 1 | 2, push: { x: number; y: number } | null): number {
	if (moment === 0) return 0;
	let sway: keyof typeof SWAYS = "along";
	if (push !== null && Math.abs(push.x) >= Math.abs(push.y) && push.x !== 0) {
		sway = push.x > 0 ? "right" : "left";
	}
	return SWAYS[sway][moment - 1]!;
}

/** A dummy of sacks and straw on a post, with a target on its chest. */
function drawDummy(lean: number): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	let at = (x: number, y: number) => x - lean * ((86 - y) / 60);
	sketch.each((x, y) => {
		let across = at(x, y) - 32;
		let light = (width: number) =>
			band(
				across / width,
				[
					[-0.45, "e"],
					[0.3, "f"],
					[0.72, "h"],
				],
				"i",
			);
		if (y > 12 && y < 32 && Math.hypot(across / 9.5, (y - 22) / 10) < 1) {
			return y === 28 || y === 29 ? "3" : light(9.5);
		}
		if (y > 37 && y < 44 && Math.abs(across) < 27) {
			if (Math.abs(across) > 23) return grain(x, y, 212) < 0.5 ? "u" : "v";
			if (Math.abs(across) > 13) return y < 40 ? "E" : "G";
		}
		if (y > 31 && y < 68) {
			let half = 14 - Math.abs(y - 48) * 0.12;
			if (Math.abs(across) < half) {
				let far = Math.hypot(across, y - 49);
				if (far < 2.5) return "3";
				if (far < 5.5) return "A";
				if (far < 8.5) return "3";
				if (y === 34 || y === 65) return "G";
				return light(half);
			}
		}
		if (y > 66 && y < 73 && Math.abs(across) < 12) return grain(x, y >> 1, 213) < 0.5 ? "u" : "v";
		if (y > 67 && y < 88 && Math.abs(across) < 3) return across < -1 ? "E" : "F";
		return null;
	});
	for (let side of [-1, 1]) {
		for (let y of [18, 19]) sketch.fill(Math.round(32 + lean * 1.1 + side * 4), y, 2, 1, "0");
	}
	sketch.fill(18, 86, 28, 4, "F").fill(18, 86, 28, 1, "E");
	return ground(outline(sketch), 32, 89, 20, 5);
}

/** The dummy by how it leans, in the order `dummyFrame` counts them. */
export const DUMMIES: Family = familyOf(
	Object.fromEntries(DUMMY_LEANS.map((lean, moment) => [moment, drawDummy(lean)])),
	TOWN_PALETTE,
);
