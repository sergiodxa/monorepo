/**
 * The shadows the wall leaves on the ground around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, grain } from "../../sketch";
import { flip } from "../../sprite";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The shadow of a wall on the ground beside it, wider on the side away from the light. */
export function drawShade(width: number): string[] {
	return new Sketch()
		.each((x, y) => (x < width + (grain(0, y >> 3, 176) > 0.5 ? 1 : 0) ? "_" : null))
		.tile();
}

/** The shadow behind the wall along the bottom, on the ground next to its back. */
export function drawBehind(): string[] {
	return new Sketch()
		.each((x, y) => (y > 21 - (grain(x >> 3, 0, 180) > 0.5 ? 1 : 0) ? "_" : null))
		.tile();
}

/** A layer of the shade over the way into the gate, with a soft edge. Several make it darker. */
function drawPassage(): string[] {
	return new Sketch().each((x, y) => (y > 5 || (x + y) % 2 === 0 ? "_" : null)).tile();
}

/** The shadow by where the ground is: on each side, behind the wall, and on the way into the gate. */
export const WALL_SHADES: Family = familyOf(
	{
		shade: drawShade(20),
		"shade-e": flip(drawShade(8)),
		behind: drawBehind(),
		passage: drawPassage(),
	},
	TOWN_PALETTE,
);
