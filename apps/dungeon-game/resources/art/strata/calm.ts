/**
 * Leaves the floor of a stratum with four close tones, so the eye rests on it and finds first whatever stands or
 * lies there. The drawing of its stones stays; what goes is the grain of loose pixels on them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { countSlabs } from "./dye";
import { lightnessOf, mixPaint } from "./kit";

/** How much closer to the color of the whole floor each tone comes, from 0 to 1. */
const CLOSER = 0.45;

/** How far from the usual light of a floor a paint is to be one of the other tones. */
const STEPS = { joint: -0.085, dark: -0.035, light: 0.045 } as const;

/** The keys the four tones are written with. */
type Band = "0" | "1" | "2" | "3";

/** The tone a paint belongs to, by how much lighter than the usual one it is. */
function bandOf(off: number): Band {
	if (off < STEPS.joint) return "0";
	if (off < STEPS.dark) return "1";
	return off > STEPS.light ? "3" : "2";
}

/** Turns the pixels of a grid that are alone in their tone into something else. */
function settle(grid: Grid, instead: string): string[] {
	let isAlike = (x: number, y: number, key: string) => (grid[y]?.[x] ?? key) === key;
	return grid.map((row, y) =>
		Array.from(row, (key, x) => {
			let alike = 0;
			for (let line = y - 1; line <= y + 1; line++) {
				for (let column = x - 1; column <= x + 1; column++) if (isAlike(column, line, key)) alike++;
			}
			return key === "." || alike > 2 ? key : instead;
		}).join(""),
	);
}

/** The color some paints make together, by how much of a floor each covers. */
function averageOf(palette: Palette, counts: ReadonlyArray<readonly [string, number]>): string {
	let size = 0;
	return counts.reduce((mixed, [key, count]) => {
		size += count;
		return mixPaint(mixed, palette[key]!, count / size);
	}, "#000000");
}

/** A floor in rows, with the colors of their keys. */
interface Floor {
	tiles: TileSet;
	palette: Palette;
}

/** Gives a floor its four tones. Its clear paints only shade what is under them, and stay. */
export function calmFloor({ palette, tiles }: Floor): Floor {
	let counts = [...countSlabs(tiles)];
	let middle = averageOf(palette, counts);
	let bandOfKey = (key: string) => bandOf(lightnessOf(palette[key]!) - lightnessOf(middle));
	let calm: Record<string, string> = {};
	for (let band of ["0", "1", "2", "3"] as const) {
		let own = counts.filter(([key]) => bandOfKey(key) === band);
		calm[band] = mixPaint(own.length > 0 ? averageOf(palette, own) : middle, middle, CLOSER);
	}
	let clear = Object.keys(palette).filter((key) => palette[key]!.length > 7);
	let written = new Map(clear.map((key, index) => [key, String.fromCharCode(0x61 + index)]));
	for (let [key, name] of written) calm[name] = palette[key]!;
	let write = (key: string) => (key === "." ? key : (written.get(key) ?? bandOfKey(key)));
	return {
		palette: calm satisfies Palette,
		tiles: Object.fromEntries(
			Object.entries(tiles).map(([name, grid]) => {
				let toned = grid.map((row) => Array.from(row, write).join(""));
				return [name, settle(toned, name.startsWith("slab-") ? "2" : ".")];
			}),
		),
	};
}
