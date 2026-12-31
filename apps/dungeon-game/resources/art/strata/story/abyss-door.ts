/**
 * The great door of the Abyss, shut and as it opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";

import { COLORS } from "./colors";

/** How many moments the great door has: three while it is shut, by its light, and three as it opens. */
export const ABYSS_DOOR = { shut: 3, opening: 3, columns: 4, rows: 3 } as const;

/** Whether the writing on the great door takes a pixel: each ring has a letter at every step around it. */
function isRune(turn: number, far: number, radius: number): boolean {
	let step = Math.floor(((turn + Math.PI) / (Math.PI * 2)) * 22);
	let within = (((turn + Math.PI) / (Math.PI * 2)) * 22) % 1;
	let line = Math.floor(far - radius);
	return (
		within > 0.2 &&
		within < 0.8 &&
		line >= 0 &&
		line < 5 &&
		grain(step * 7 + line, Math.floor(within * 4), 224) < 0.55
	);
}

/** The inside of the Abyss: a violet dark with far lights and a slow whirl. */
function abyssAt(x: number, y: number): string {
	let [across, down] = [x - 63.5, y - 54];
	let far = Math.hypot(across, down * 1.1);
	let whirl = Math.sin(Math.atan2(down, across) * 2 + far * 0.16);
	if (grain(x, y, 225) < 0.012) return "1";
	if (grain(x, y, 226) < 0.02) return "2";
	if (far < 9) return "2";
	if (far < 15) return whirl > 0 ? "2" : "3";
	if (whirl > 0.72) return far < 32 ? "3" : "4";
	return whirl > 0.2 ? "V" : "v";
}

/** The great door: a frame of dark stone and two leaves with rings of writing around a crystal eye. */
function drawAbyssDoor(light: number, open: number): Sketch {
	let [width, height] = [TILE * ABYSS_DOOR.columns, TILE * ABYSS_DOOR.rows];
	let gap = open * 21;
	return new Sketch(height, width).each((x, y) => {
		let across = Math.abs(x - 63.5);
		let arch = y < 48 ? Math.hypot(across, y - 48) : across;
		let isPast = arch > 63.5 || (y < 48 && arch > 48 + 14);
		if (isPast) return null;
		if (arch > 46) {
			if (arch > 61.5 || arch < 47.5) return "0";
			if (y > 88) return y === 89 ? "a" : band(y, [[93, "b"]], "c");
			let step = y < 48 ? Math.atan2(48 - y, x - 63.5) * 9 : y / 8;
			if (((step % 2) + 2) % 2 < 0.22) return "0";
			if (light > 0 && Math.abs(arch - 54) < 1.6 && ((step % 2) + 2) % 2 > 0.8)
				return light === 2 ? "2" : "3";
			return band(
				arch - 47 + (x > 63 ? 5 : 0),
				[
					[4, "a"],
					[11, "b"],
				],
				"c",
			);
		}
		if (y > 93) return "0";
		if (across < gap) return abyssAt(x, y);
		let from = across - gap;
		if (from < 1.2) return open > 0 ? "2" : "0";
		if (open > 0 && from < 2.4) return "3";
		let [cx, cy] = [across - gap, y - 54];
		let far = Math.hypot(cx, cy);
		if (far < 13) {
			if (far > 11.4) return "0";
			let eye = cx * 1.9 + Math.abs(cy);
			if (eye < 9.6) return light === 2 || eye < 4 ? "1" : "2";
			return light > 0 ? "3" : "4";
		}
		let turn = Math.atan2(cy, x < 64 ? -cx : cx);
		for (let radius of [17, 29]) {
			if (Math.abs(far - radius + 2) < 0.7 || Math.abs(far - radius - 7) < 0.7) return "0";
			if (far >= radius && isRune(turn, far, radius)) return ["4", "3", "2"][light]!;
		}
		if (arch > 43) return "d";
		if (y % 24 === 23) return "e";
		return grain(x >> 1, y >> 1, 227) < 0.12 ? "e" : band(far, [[27, "c"]], "d");
	});
}

/** The door at every moment: `shut` by its light and `open` by its step. */
export const ABYSS_DOORS: Family = familyOf(
	Object.fromEntries([
		...Array.from(
			{ length: ABYSS_DOOR.shut },
			(_, light) => [`shut-${light}`, drawAbyssDoor(light, 0)] as const,
		),
		...Array.from(
			{ length: ABYSS_DOOR.opening },
			(_, step) => [`open-${step}`, drawAbyssDoor(2, (step + 1) / 1.5)] as const,
		),
	]),
	COLORS,
);
