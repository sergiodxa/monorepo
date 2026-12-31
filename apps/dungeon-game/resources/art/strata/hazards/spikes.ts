/**
 * The plate of spikes of a floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE, grain } from "../../sketch";
import { familyOf } from "../../tileset";

/** The moments of the spikes in order. Only the last one hurts; none is solid. */
export const SPIKES = { down: "spikes-0", rising: "spikes-1", up: "spikes-2" } as const;

/** The middle of each hole of the plate. */
const HOLES = [6, 16, 26].flatMap((x) => [9, 19, 29].map((y) => [x, y] as const));

/** The plate with its spikes at one of their moments, as tall as they are then. */
function drawPlate(height: number, isWarning: boolean): Grid {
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

/** Draws the plate at every moment, in the colors of the traps of a stratum. */
export function drawSpikes(colors: Palette): Family {
	return familyOf(
		{
			[SPIKES.down]: drawPlate(0, false),
			[SPIKES.rising]: drawPlate(4, true),
			[SPIKES.up]: drawPlate(12, false),
		},
		colors,
	);
}
