/**
 * The traps of a room, in the stone of its stratum: a plate with spikes that come up from it, and the
 * slits that arrows fly out of, each one with a moment that warns before it strikes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";

import { band, grain, Sketch, TILE } from "../sketch";
import { flip } from "../sprite";

import type { Kit } from "./kit";

import { SIDE } from "./walls";

/** The moments of the spikes in order. Only the last one hurts; none is solid. */
export const SPIKES = { down: "spikes-0", rising: "spikes-1", up: "spikes-2" } as const;

/** The moments of a slit, whose names end with the wall it is in. An arrow leaves it when it glows. */
export const SLITS = { idle: "slit-0", aiming: "slit-1" } as const;

/** The middle of each hole of the plate. */
const HOLES = [6, 16, 26].flatMap((x) => [9, 19, 29].map((y) => [x, y] as const));

/** The plate with its spikes at one of their moments, as tall as they are then. */
function drawSpikes(height: number, isWarning: boolean): Grid {
	let sketch = new Sketch().each((x, y) => {
		let inset = Math.min(x, y, TILE - 1 - x, TILE - 1 - y);
		if (inset === 0) return "0";
		if (inset === 1) return x < 2 || y < 2 ? "l" : "k";
		if (inset === 2) return x < 3 || y < 3 ? "m" : "0";
		return grain(x >> 1, y >> 1, 141) < 0.1 ? "k" : "p";
	});
	for (let [x, y] of HOLES) {
		sketch.fill(x - 3, y - 2, 6, 3, "0").fill(x - 2, y - 3, 4, 5, "0");
		if (isWarning) sketch.fill(x - 2, y - 1, 4, 1, "r");
	}
	for (let [x, y] of HOLES) {
		for (let up = 0; up < height; up++) {
			let half = Math.min(2, Math.ceil((height - up) / 4));
			let line = y - up;
			sketch.fill(x - half - 1, line, half * 2 + 2, 1, "0");
			sketch.fill(x - half, line, half, 1, up > height - 4 ? "w" : "s");
			sketch.fill(x, line, half, 1, up > height - 4 ? "s" : "t");
		}
		if (height > 0) sketch.fill(x - 1, y - height, 2, 1, "0");
	}
	return sketch.tile();
}

/** A slit in the far wall, in a block of iron, to draw over the lower half of a face. */
function drawSlit(isAiming: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			if (x < 8 || x > 23 || y < 3 || y > 25) return null;
			let inset = Math.min(x - 8, 23 - x, y - 3, 25 - y);
			if (inset === 0) return "0";
			let isOpening = Math.abs(x - 15.5) < 2.5 && y > 6 && y < 22;
			let isWide = Math.abs(x - 15.5) < 5.5 && y > 11 && y < 17;
			if (isOpening || isWide) {
				if (!isAiming) return y > 12 && y < 16 && Math.abs(x - 15.5) < 1.5 ? "k" : "0";
				let far = Math.hypot(x - 15.5, y - 14);
				return band(
					far,
					[
						[2, "w"],
						[4, "o"],
						[7, "r"],
					],
					"0",
				);
			}
			if (inset === 1) return x < 10 || y < 5 ? "l" : "k";
			let bolt = Math.hypot(Math.abs(x - 15.5) - 5, Math.abs(y - 14) - 8.5);
			return bolt < 1.2 ? "l" : "p";
		})
		.tile();
}

/** The same slit in a side wall that opens to its left, to draw over the face of that wall. */
function drawSideSlit(isAiming: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			if (x > SIDE - 3 || x < 2 || y < 7 || y > 24) return null;
			let inset = Math.min(x - 2, SIDE - 3 - x, y - 7, 24 - y);
			if (inset === 0) return "0";
			if (Math.abs(y - 15.5) < 2.5 && x < 11) {
				if (!isAiming) return "0";
				return band(
					x,
					[
						[5, "w"],
						[8, "o"],
					],
					"r",
				);
			}
			if (inset === 1) return y < 9 ? "l" : "k";
			return "p";
		})
		.tile();
}

/** Turns a tile so that its left side looks up. */
function turnUp(grid: Grid): Grid {
	return grid.map((_, y) => grid.map((row) => row[y]!).join(""));
}

/** Iron and the light of a warning. */
const IRON: Palette = {
	w: "#fff8d8",
	s: "#ccd4e4",
	t: "#7c84a0",
	o: "#ffb040",
	r: "#e0482c",
};

/** Draws the traps with the colors of a stratum's floor. */
export function drawHazards(palette: Palette): Kit {
	let tiles: Record<string, Grid> = {
		[SPIKES.down]: drawSpikes(0, false),
		[SPIKES.rising]: drawSpikes(4, true),
		[SPIKES.up]: drawSpikes(12, false),
	};
	for (let [name, isAiming] of [
		[SLITS.idle, false],
		[SLITS.aiming, true],
	] as const) {
		let side = drawSideSlit(isAiming);
		tiles[`${name}-up`] = drawSlit(isAiming);
		tiles[`${name}-left`] = flip(side);
		tiles[`${name}-right`] = side;
		tiles[`${name}-down`] = turnUp(side);
	}
	return {
		tiles,
		palette: {
			...IRON,
			0: palette["0"]!,
			p: palette["e"]!,
			k: palette["d"]!,
			m: palette["b"]!,
			l: palette["f"]!,
		},
	};
}
