/**
 * The slits the arrows leave, in each wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, band } from "../../sketch";
import { flip } from "../../sprite";
import { familyOf } from "../../tileset";
import { SIDE } from "../walls";

/** The moments of a slit, whose names end with the wall it is in. An arrow leaves it when it glows. */
export const SLITS = { idle: "slit-0", aiming: "slit-1" } as const;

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

/** Draws the slits of every wall at every moment, in the colors of the traps of a stratum. */
export function drawSlits(colors: Palette): Family {
	let tiles: Record<string, Grid> = {};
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
	return familyOf(tiles, colors);
}
