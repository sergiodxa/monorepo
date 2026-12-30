/**
 * The other grounds of each style: two that take turns with its usual floor from room to room, and what the steps
 * of many people leave between its doors. They take less of the color of the style than its floor does, so each one
 * is a place of its own, and they are as light as it is, so whatever stands on them can be seen as well.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleId } from "~/app/services/game/world/types";

import type { Drawing } from "../../item";
import type { Palette } from "../../sprite";
import type { Kit } from "../kit";

import { countSlabs, dyePaints, lightOf } from "../dye";
import { mixPaint } from "../kit";

import type { Pattern } from "./patterns";

import { ABYSS } from "./abyss";
import { CAVES } from "./caves";
import { FOREST } from "./forest";
import { FORGE } from "./forge";
import { FROZEN } from "./frozen";
import { SWATCH } from "./patterns";
import { RUINS } from "./ruins";

/** What a ground is made of. */
export interface Material {
	pattern: Pattern;
	/** The color of its pieces before the style leaves its own on them. Only its tint counts. */
	color: string;
	/** How light it is against the usual floor of its style, which is 1. */
	light?: number;
	/** The same in the Abyss, where loot is found by the floor its glow uncovers; without it, `light`. */
	below?: number;
}

/** The other grounds of a style. */
export interface Grounds {
	/** The two that take turns with its usual floor; the one a room does not have shows in its patches. */
	others: readonly [Material, Material];
	/** The ground of the paths between doors. */
	path: Material;
}

/** A square of ground as a drawing, which repeats without a seam. */
export type Swatch = Pick<Drawing, "grid" | "palette">;

/** The other grounds of a style, drawn. */
export interface Swatches {
	others: readonly [Swatch, Swatch];
	path: Swatch;
}

/** The grounds of every style that has them. */
export const GROUNDS: Readonly<Record<StyleId, Grounds>> = {
	...CAVES,
	...FOREST,
	...RUINS,
	...FORGE,
	...FROZEN,
	...ABYSS,
};

/** How much of the color of a style its other grounds take, against its usual floor. */
const MIXED = 0.45;

/** How far each tone is from the body of a piece: toward black, or toward white. */
const TONES = { joint: 0.34, dark: 0.13, light: 0.1 } as const;

/** How light a path is against the floor it crosses. */
const WORN = 1.18;

/** Draws a material as light as it has to be, with its part of the color of a style. */
function drawSwatch(
	{ below, color, light = 1, pattern }: Material,
	style: StyleId,
	{ floor, isBelow }: { floor: number; isBelow: boolean },
): Swatch {
	let grid = Array.from({ length: SWATCH }, (_row, y) =>
		Array.from({ length: SWATCH }, (_column, x) => pattern(x, y)).join(""),
	);
	let palette: Palette = {
		0: mixPaint(color, "#08060e", TONES.joint),
		1: mixPaint(color, "#08060e", TONES.dark),
		2: color,
		3: mixPaint(color, "#ffffff", TONES.light),
	};
	let counts = countSlabs({ "slab-swatch": grid });
	let kept = (floor * (isBelow ? (below ?? light) : light)) / lightOf(palette, counts);
	return { grid, palette: dyePaints(palette, counts, style, { kept, part: MIXED }) };
}

/** Draws the other grounds of a style for its floor, which can be one of the Abyss. */
export function drawGrounds(
	style: StyleId,
	{ palette, tiles }: Kit,
	{ isBelow = false }: { isBelow?: boolean } = {},
): Swatches {
	let grounds = GROUNDS[style];
	let place = { floor: lightOf(palette, countSlabs(tiles)), isBelow };
	let [one, other] = grounds.others;
	return {
		others: [drawSwatch(one, style, place), drawSwatch(other, style, place)],
		path: drawSwatch({ light: WORN, ...grounds.path }, style, place),
	};
}
