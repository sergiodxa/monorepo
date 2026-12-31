/**
 * The seal over the doors of a room: chains that a crystal holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { Family } from "../tileset";

import { Sketch, TILE } from "../sketch";
import { familyOf } from "../tileset";

/** The moments of the seal's light, from dim to bright. */
export const SEAL_FRAMES = 3;

/** The seal: chains from the corners to a crystal that holds them. */
function drawSeal(width: number, height: number, moment: number): Sketch {
	let [cx, cy] = [(width - 1) / 2, (height - 1) / 2];
	let sketch = new Sketch(height, width);
	sketch.each((x, y) => {
		for (let side of [1, -1]) {
			let [across, down] = [x - cx, (y - cy) * side];
			let along = (across * width + down * height) / Math.hypot(width, height);
			let off = (across * height - down * width) / Math.hypot(width, height);
			if (Math.abs(off) > 3) continue;
			let isLink = ((along % 8) + 8) % 8 < 5;
			if (isLink) {
				if (Math.abs(off) > 2) return "o";
				if (Math.abs(off) < 0.8 && ((along % 8) + 8) % 8 > 1) return "o";
				return off < 0 ? "c" : "C";
			}
			if (Math.abs(off) < 1) return "C";
		}
		return null;
	});
	let half = Math.min(width, height) * 0.24;
	return sketch.each((x, y) => {
		let [across, down] = [Math.abs(x - cx) * 1.35, Math.abs(y - cy)];
		let far = across + down;
		if (far > half * 1.6 + 1.6) return null;
		if (far > half * 1.6) return "o";
		if (far > half * 1.6 - 1.6) return moment === 2 ? "1" : "2";
		if (x < cx && y < cy) return moment === 0 ? "2" : "1";
		return x < cx || y < cy || moment === 2 ? "2" : "3";
	});
}

const SEAL_COLORS: Palette = {
	o: "#14101e",
	c: "#c8ccdc",
	C: "#74788e",
	1: "#fff4ff",
	2: "#f08cff",
	3: "#9038c8",
};

/** Draws the seal for the doors of every wall. It covers a shut door. */
export function drawSeals(): Family {
	let tiles: Record<string, Grid> = {};
	for (let moment = 0; moment < SEAL_FRAMES; moment++) {
		Object.assign(tiles, drawSeal(TILE * 2, 60, moment).cut(`seal-up-${moment}`));
		Object.assign(tiles, drawSeal(26, TILE * 2, moment).cut(`seal-left-${moment}`));
		Object.assign(tiles, drawSeal(26, TILE * 2, moment).cut(`seal-right-${moment}`));
		Object.assign(tiles, drawSeal(TILE * 2, 26, moment).cut(`seal-down-${moment}`));
	}
	return familyOf(tiles, SEAL_COLORS);
}
