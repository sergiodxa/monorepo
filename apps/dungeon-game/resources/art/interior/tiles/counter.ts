/**
 * The counters of the trades, with the leaves that go back to the wall and the corners where they join.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import type { Trade } from "./trades";

import { woodAt } from "./wood";

/** The front of a counter, under its top: cloth with a fringe, dressed stone or boards. */
function frontAt(trade: Trade, x: number, y: number): string {
	if (trade === "guild") {
		let isFrame = y > 57 || x % 32 < 2 || x % 32 > 29;
		if (isFrame) return woodAt(x, y, 201);
		if (y < 40 || y > 54) return "v";
		let far = Math.abs((x % 32) - 15.5) + Math.abs(y - 47);
		if (far < 4) return "u";
		return far < 6 ? "w" : band(y, [[43, "β"]], "γ");
	}
	if (trade === "smith") {
		let line = (y - 36) % 9;
		let along = (x + (Math.floor((y - 36) / 9) % 2) * 8) % 16;
		if (line === 8 || along === 15) return "Y";
		return line === 0 || along === 0 ? "V" : band(grain(x, y, 202), [[0.08, "X"]], "W");
	}
	if (y > 57) return "G";
	if (x % 8 === 7) return "H";
	return x % 8 === 0 ? "E" : woodAt(x, y, 203);
}

/** One tile of a counter, two high: its top, seen from above, and its front down to the floor. */
function drawCounter(trade: Trade): Sketch {
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		if (y < 13 || y > 63) return null;
		if (y === 13 || y === 35 || y === 63) return "0";
		if (y < 32)
			return y === 14
				? "e"
				: woodAt(x, y >> 1, 204)
						.replace("F", "E")
						.replace("G", "F");
		if (y < 35) return y === 32 ? "E" : "G";
		if (y < 38) return trade === "smith" ? "Y" : "H";
		return frontAt(trade, x, y);
	});
}

/** How wide the leaves of a counter that go back to the wall are, in pixels. */
const LEAF = 22;

/** The dark line that ends a counter away from the walls, for its two rows. */
export function drawEnd(x: number): Sketch {
	return new Sketch().fill(x, 0, 1, TILE, "0");
}

/** The leaf of a counter that goes back to the wall, as high as the counter, seen from above. */
function drawReturn(isLeft: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isLeft ? x : TILE - 1 - x;
			if (across >= LEAF) return null;
			if (across === 0 || across === LEAF - 1) return "0";
			if (across === 1) return "e";
			if (across === LEAF - 2) return "G";
			return grain(across >> 1, y >> 3, 204) < 0.16 ? "F" : "E";
		})
		.tile();
}

/** The corner where a leaf meets the front of its counter, joined at an angle. */
export function drawJoint(isLeft: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isLeft ? x : TILE - 1 - x;
			if (across < 1 || across > LEAF - 2 || y < 13 || y > 31) return null;
			let bend = across + y - (LEAF + 11);
			if (Math.abs(bend) < 1) return "G";
			if (bend > 0) return null;
			if (across === 1) return "e";
			return grain(across >> 1, y >> 3, 204) < 0.16 ? "F" : "E";
		})
		.tile();
}

/** The counter of each trade, one tile that repeats. */
export const COUNTERS: Family = familyOf(
	{ guild: drawCounter("guild"), smith: drawCounter("smith"), shop: drawCounter("shop") },
	TOWN_PALETTE,
);

/** The line that ends a counter, by its side. */
export const COUNTER_ENDS: Family = familyOf(
	{ w: drawEnd(0).tile(), e: drawEnd(TILE - 1).tile() },
	TOWN_PALETTE,
);

/** The leaf that goes back to the wall, by its side. */
export const COUNTER_RETURNS: Family = familyOf(
	{ w: drawReturn(true), e: drawReturn(false) },
	TOWN_PALETTE,
);

/** The corner where that leaf starts, by its side. */
export const COUNTER_JOINTS: Family = familyOf(
	{ w: drawJoint(true), e: drawJoint(false) },
	TOWN_PALETTE,
);
