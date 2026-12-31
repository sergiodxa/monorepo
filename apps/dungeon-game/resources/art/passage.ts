/**
 * The mouth of the passage between a floor's two stairs: a low cave in the far wall, framed by rough stones,
 * whose floor goes in from the room's and is lost in the dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Plate } from "./bitmap";

import { grain, Sketch } from "./sketch";
import { drawn } from "./tileset";

/** The size of the drawing, how far from its sides the hole is, and how high its round top starts. */
const MOUTH = { width: 54, height: 52, stone: 9, arch: 27 } as const;

/** The stones around the hole, from one foot over the top to the other. */
const STONES = 9;

/** How far a pixel is into the ring of stones, from the hole out, and how far along it, from 0 to 1. */
function ringAt(x: number, y: number): { out: number; along: number } {
	let middle = (MOUTH.width - 1) / 2;
	let radius = MOUTH.width / 2 - MOUTH.stone;
	let across = x - middle;
	let up = MOUTH.arch - y;
	let foot = MOUTH.height - MOUTH.arch;
	let length = Math.PI * radius + foot * 2;
	if (up <= 0) {
		let along = across < 0 ? foot + up : length - foot - up;
		return { out: Math.abs(across) - radius, along: along / length };
	}
	let angle = Math.atan2(up, -across);
	return { out: Math.hypot(across, up) - radius, along: (foot + angle * radius) / length };
}

/** The dark inside: a floor of earth that fades, under walls that only show close to the stones. */
function insideAt(x: number, y: number, out: number): string {
	let floor = y - (MOUTH.height - 13);
	if (floor > 0 && grain(x >> 1, y, 163) < (floor - 1) / 9) return floor > 8 ? "4" : "3";
	if (floor > 3) return "2";
	if (out > -3) return "W";
	return out > -5 && grain(x >> 1, y >> 1, 161) < 0.5 ? "W" : "d";
}

/** The mouth, in the colors of the caves; each stratum gives it its own. */
export const PASSAGE: Plate = {
	detail: 2,
	bitmap: drawn(
		new Sketch(MOUTH.height, MOUTH.width)
			.each((x, y) => {
				let { along, out } = ringAt(x, y);
				if (out < -0.5) return insideAt(x, y, out);
				let place = along * STONES;
				let stone = Math.min(STONES - 1, Math.floor(place));
				let deep = MOUTH.stone - 0.5 - (grain(stone, 5, 157) < 0.5 ? 2 : 0);
				if (out > deep) return null;
				let within = Math.min(place - stone, stone + 1 - place) * 11;
				if (within < 0.7 || out < 0.7 || out > deep - 1.2 || y === MOUTH.height - 1) return "o";
				let isLit = x < MOUTH.width / 2 ? place - stone > 0.5 : place - stone < 0.5;
				if (out > deep - 3) return isLit || y < MOUTH.arch ? "c" : "t";
				if (out < 2.4) return "S";
				return grain(x >> 1, y >> 1, 159) < 0.22 ? "t" : "s";
			})
			.grid(),
		{
			2: "#2e2938",
			3: "#453e4c",
			4: "#5e5560",
			o: "#1a1624",
			c: "#b8b4d2",
			s: "#8f8cab",
			t: "#716d90",
			S: "#504c6c",
			W: "#1f1b30",
			d: "#0c0916",
		},
	),
};
