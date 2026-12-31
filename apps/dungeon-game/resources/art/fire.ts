/**
 * Fire that has no logs under it: the tongues that the statue of Kagutsuchi holds, and the flames that
 * wrap a foe on fire, some behind it and some before its feet, so what burns can still be recognized.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Plate } from "./bitmap";
import type { Palette } from "./sprite";

import { band, Sketch } from "./sketch";
import { drawn } from "./tileset";

/** Fire from its heart to its edge. */
export const FIRE_COLORS: Palette = { w: "#fff2b0", f: "#ffc444", r: "#f47c2c", R: "#b83c28" };

/** A tongue of fire by its foot, with how far it leans as it climbs. */
export type Tongue = readonly [
	x: number,
	foot: number,
	height: number,
	width: number,
	lean: number,
];

/** Paints tongues of fire that join in one flame: red at its edge, and lighter towards its heart. */
export function burn(sketch: Sketch, tongues: ReadonlyArray<Tongue>): Sketch {
	let depthAt = (column: number, row: number): number => {
		let depths = tongues.map(([x, foot, height, width, lean]) => {
			let up = (foot - row) / height;
			if (up < -0.05 || up > 1) return -9;
			let middle = x + lean * up * up;
			let base = Math.min(1, 0.45 + up * 4);
			let half = (width / 2) * base * Math.sqrt(1 - up) * (0.75 + 0.45 * Math.sin(up * Math.PI));
			return half - Math.abs(column - middle);
		});
		return Math.max(...depths);
	};
	return sketch.each((x, y) => {
		let around = Math.max(
			depthAt(x - 1, y),
			depthAt(x + 1, y),
			depthAt(x, y - 1),
			depthAt(x, y + 1),
		);
		if (depthAt(x, y) < 0) return around < 0 ? null : "o";
		let depth = Math.min(depthAt(x - 1, y), depthAt(x + 1, y), depthAt(x, y - 2));
		return band(
			depth,
			[
				[0, "R"],
				[1, "r"],
				[2.6, "f"],
			],
			"w",
		);
	});
}

/** The colors of flames that wrap somebody: their edge is dark red, as they carry no stone outline. */
const PALETTE: Palette = { ...FIRE_COLORS, o: "#6a1c24" };

/** The moments of the flames behind somebody, as tall as they are. */
const BEHIND: ReadonlyArray<ReadonlyArray<Tongue>> = [
	[
		[6, 58, 38, 11, -2],
		[14, 60, 58, 14, -4],
		[25, 60, 63, 16, 3],
		[37, 58, 46, 12, 3],
	],
	[
		[6, 58, 48, 11, 2],
		[15, 60, 62, 14, 2],
		[27, 60, 55, 16, 5],
		[38, 58, 36, 12, -2],
	],
	[
		[7, 58, 43, 12, -4],
		[16, 60, 54, 14, -2],
		[25, 60, 60, 16, -3],
		[37, 58, 51, 12, 2],
	],
];

/** The moments of the flames before somebody's feet, low enough to leave the figure in sight. */
const BEFORE: ReadonlyArray<ReadonlyArray<Tongue>> = [
	[
		[7, 23, 17, 9, 2],
		[16, 27, 10, 9, -2],
		[27, 27, 13, 9, 2],
		[37, 24, 19, 9, -2],
	],
	[
		[7, 24, 21, 9, -2],
		[17, 27, 13, 9, 2],
		[27, 26, 9, 9, -2],
		[37, 23, 15, 9, 2],
	],
	[
		[7, 23, 14, 9, -1],
		[16, 26, 11, 9, 1],
		[26, 27, 14, 9, -1],
		[37, 24, 21, 9, 1],
	],
];

/** Draws each moment of some flames in a grid as wide as somebody with their arms out. */
function drawMoments(
	moments: ReadonlyArray<ReadonlyArray<Tongue>>,
	height: number,
): ReadonlyArray<Plate> {
	return moments.map((tongues) => ({
		detail: 2,
		bitmap: drawn(burn(new Sketch(height, 44), tongues), PALETTE),
	}));
}

/** The flames that wrap a foe on fire, in the order they move. */
export const FLAMES_BEHIND = drawMoments(BEHIND, 64);

/** The flames over the feet of a foe on fire, in the order they move. */
export const FLAMES_BEFORE = drawMoments(BEFORE, 28);
