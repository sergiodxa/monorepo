/**
 * The signs of the places that came later, on boards like the ones of the trades.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** What each new sign shows, on a board like the ones of the town. */
export const EMBLEMS = {
	bank: [
		"...0000...",
		"..0uuuu0..",
		".0uvvvvw0.",
		".0uv00vw0.",
		".0uv00vw0.",
		".0uvvvvw0.",
		"..0wwww0..",
		"...0000...",
	],
	inn: [
		"..........",
		".0......0.",
		".0.000..0.",
		".00RRR000.",
		".0yyyyyy0.",
		".0yyyyyy0.",
		".00000000.",
		".0......0.",
	],
	kitchen: [
		"...0..0...",
		"..0..0....",
		"...0..0...",
		".00000000.",
		"0667777880",
		".06777780.",
		".06777780.",
		"..000000..",
	],
	barber: [
		".000..000.",
		".0g0..0g0.",
		"..0600670.",
		"...06670..",
		"...00000..",
		"..0300030.",
		".030..0030",
		"..0....00.",
	],
	ranch: [
		".00....00.",
		"0FF0..0FF0",
		"0FF0000FF0",
		".00FFFF00.",
		".0FFFFFF0.",
		".0FFFFFF0.",
		"..0FFFF0..",
		"...0000...",
	],
	lift: [
		"....00....",
		"...0uv0...",
		"..0uvvw0..",
		".000vw000.",
		"...0vw0...",
		"...0vw0...",
		"...0vw0...",
		"...0000...",
	],
} as const satisfies Record<string, Grid>;

/** A place with a sign of its own. */
export type ServiceSign = keyof typeof EMBLEMS;

/** A board that hangs from an iron arm, with an emblem on it. */
export function drawSign(emblem: Grid): Grid {
	return new Sketch()
		.fill(3, 2, 26, 3, "0")
		.fill(4, 3, 24, 1, "7")
		.fill(8, 5, 1, 4, "0")
		.fill(23, 5, 1, 4, "0")
		.fill(5, 8, 22, 19, "0")
		.fill(6, 9, 20, 17, "E")
		.fill(7, 10, 18, 15, "B")
		.fill(7, 10, 18, 1, "A")
		.stamp(emblem, 11, 13)
		.tile();
}

/** The sign of each place, by its name. */
export const SERVICE_SIGNS: Family = familyOf(
	Object.fromEntries(Object.entries(EMBLEMS).map(([name, emblem]) => [name, drawSign(emblem)])),
	TOWN_PALETTE,
);
