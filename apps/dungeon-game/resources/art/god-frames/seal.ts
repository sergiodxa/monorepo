/**
 * How a seal is made: a round, square or cut piece with a rim lit from the upper left, and a sign in its middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../sprite";

import { IN_LIGHT } from "../plain-light";

/** The side of a seal and the length of a border before it repeats, in pixels of the drawing. */
export const FRAME_TILE = 16;

/** Where the ten by ten of a sign begins in its seal. */
const SIGN = 3;

/** The outline of a seal, by how far a place is from its middle. */
const MOUNTS = {
	square: (across: number, down: number) => Math.max(across, down),
	round: (across: number, down: number) => Math.hypot(across, down),
	cut: (across: number, down: number) => Math.max(across, down, (across + down) * 0.72),
} as const;

/** Sets a sign of ten by ten in a seal: a dark edge, a rim lit from the upper left, and the field. */
export function sealOf(mount: keyof typeof MOUNTS, sign: Grid) {
	let rows = Array.from({ length: FRAME_TILE }, (_, y) =>
		Array.from({ length: FRAME_TILE }, (__, x) => {
			let mark = sign[y - SIGN]?.[x - SIGN] ?? ".";
			if (mark !== ".") return mark;
			let [across, down] = [x - 7.5, y - 7.5];
			let far = MOUNTS[mount](Math.abs(across), Math.abs(down));
			if (far > 8) return ".";
			if (far > 7) return "k";
			if (far > 6) return across + down < 0 ? "b" : "m";
			return "d";
		}).join(""),
	);
	return Bitmap.parse(rows, { palettes: IN_LIGHT });
}
