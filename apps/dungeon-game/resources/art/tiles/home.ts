/**
 * The tiles of a home: boards on the floor, and plaster over a panel of wood on the walls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";
import type { Family } from "../tileset";

import { Sketch, TILE, band, grain } from "../sketch";
import { familyOf } from "../tileset";

import type { Skin } from "./walls";

import { FLOOR_DECALS } from "./marks";
import { HOME_PALETTE } from "./palettes";
import { CAPS, drawJamb, drawTurn, drawWalls, pair } from "./walls";

/** The skirting board and the plaster of a side wall at home. */
function homeSideAt(distance: number): string {
	return "0TTUUUV0HHHHHHHHII"[distance]!;
}

const TIMBER: Skin = {
	face: drawPlaster,
	side: homeSideAt,
	trim: "0TTUUVUUVV00",
	skirting: { face: 8, trim: 5 },
};

/** Plaster over a panel of boards, the far wall at home. */
function drawPlaster(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 3) return "0";
		if (y < 5) return "E";
		if (y < 6 || (y === 6 && x % 2 === 0)) return "D";
		if (y < 40) {
			let chance = grain(x >> 1, y, 14);
			return band(
				chance,
				[
					[0.007, "D"],
					[0.975, "C"],
					[0.994, "B"],
				],
				"A",
			);
		}
		if (y === 40 || y === 63) return "0";
		if (y < 47) return "TTUUV0"[y - 41]!;
		let across = x % 16;
		if (y > 59) return y === 60 ? "T" : "V";
		if (across === 15) return "0";
		if (across === 0) return "T";
		if (across === 14 || y === 47) return "V";
		let isGrain = grain(across >> 1, y >> 4, Math.floor(x / 16) + 2) < 0.2;
		return isGrain ? "V" : "U";
	});
}

/** Plaster with a beam of the house's frame showing. */
function drawBeam(): Sketch {
	let beam = "0TTUUUUUUUUUUVV0";
	return drawPlaster()
		.each((x, y) => {
			let key = beam[x - 8];
			if (key === undefined || y === 63) return null;
			if (y < 5 && key !== "0") return "V";
			let isGrain = key === "U" && grain(x, y >> 3, 6) < 0.24;
			return isGrain ? "V" : key;
		})
		.stamp([".VV.", "V00V", "V0VV", ".VV."], 14, 26)
		.stamp(["00", "TV"], 11, 10)
		.stamp(["00", "TV"], 19, 10);
}

/** Two boards of a wooden floor with their grain, then whatever tells one tile from another. */
function drawPlanks(
	salt: number,
	marks: (sketch: Sketch) => Sketch = (sketch) => sketch,
): string[] {
	let sketch = new Sketch().each((x, y) => {
		let board = y >> 4;
		let down = y % 16;
		if (down === 0) return "f";
		if (down === 1) return "b";
		if (down > 13) return "d";
		if (down === 13) return "c";
		let base = board === 0 ? "a" : "e";
		let streak = grain(x >> 3, y, salt);
		if (streak < 0.16) return grain(x, y, salt + 1) < 0.8 ? "c" : base;
		return streak > 0.94 ? "b" : base;
	});
	return marks(sketch).tile();
}

/** The end of a board against the next one, with the nails that hold both. */
function drawJoint(sketch: Sketch, top: number): Sketch {
	return sketch
		.fill(14, top, 1, 14, "c")
		.fill(15, top, 1, 14, "d")
		.fill(16, top, 1, 13, "f")
		.stamp(["d", "b"], 11, top + 4)
		.stamp(["d", "b"], 11, top + 9)
		.stamp(["d", "b"], 20, top + 4)
		.stamp(["d", "b"], 20, top + 9);
}

const KNOT: Grid = ["..cccc..", ".cbaabc.", "cbaddabc", "cbadddbc", ".cbaabc.", "..cccc.."];

/** The home's tiles. */
export const HOME: Family = familyOf(
	{
		"planks-0": drawPlanks(1),
		"planks-1": drawPlanks(2, (sketch) => sketch.stamp(KNOT, 10, 4)),
		"planks-2": drawPlanks(3, (sketch) => sketch.stamp(KNOT, 17, 20)),
		"planks-top": drawPlanks(4, (sketch) => drawJoint(sketch, 0)),
		"planks-bottom": drawPlanks(5, (sketch) => drawJoint(sketch, 16)),
		"shade-n": FLOOR_DECALS["shade-n"]!,
		"shade-w": FLOOR_DECALS["shade-w"]!,
		...pair("face-0", drawPlaster()),
		...pair("post", drawBeam()),
		...pair("turn-w", drawTurn(TIMBER, false)),
		...pair("turn-e", drawTurn(TIMBER, true)),
		...pair("jamb-w", drawJamb(TIMBER, false)),
		...pair("jamb-e", drawJamb(TIMBER, true)),
		...drawWalls(TIMBER),
		...CAPS,
	},
	HOME_PALETTE,
);
