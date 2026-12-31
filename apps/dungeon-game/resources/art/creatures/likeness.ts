/**
 * What each foe looks like while it waits, as drawings laid over each other, for whatever shows one outside
 * a room. The ones of the first floors are put together from a body and what it carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FirstSpecies, FoeSpecies } from "~/app/services/game/types";

import type { Drawing } from "../item";
import type { Grid } from "../sprite";
import type { CreatureId } from "../studio/sheet";

import { BAT_FRAMES, BAT_PALETTES, FOE_PALETTES, SKELETON_FRAMES } from "../foe";
import { BONE_SHIELD, BOW, RUSTY_BLADE } from "../item";
import { asRows } from "../rows";

import { drawCreature, momentOf, POSES } from "./creature";

import { CREATURES } from "./index";

/** A drawing and the place of its upper left corner. */
export interface Piece extends Drawing {
	x: number;
	y: number;
}

/** How many frames a foe that waits has, and how many of them show each second. */
export const WAITING = POSES.idle;

/** Where a figure of the first floors holds its weapon, from the upper left corner of its body. */
const HANDS = { right: [14, 17], left: [2, 17] } as const;

/** The rows of the bones that sink as they breathe; the shins below them stay. */
const TORSO = 20;

/** A drawing turned to point up, for a blade held in front of the body. */
function pointUp(grid: Grid): string[] {
	return Array.from({ length: grid[0]!.length }, (_, y) =>
		Array.from(grid, (row) => row.at(-1 - y)!).join(""),
	);
}

/** The bones that archers, guards and skeletons share, a pixel lower in the second frame. */
function bones(frame: number): Piece {
	let [still] = SKELETON_FRAMES;
	let sunk = [".".repeat(16), ...still!.slice(0, TORSO - 1), ...still!.slice(TORSO)];
	return { grid: frame === 0 ? still! : sunk, palette: FOE_PALETTES.common, x: 0, y: 0 };
}

/** The foes put together from a body and what it carries, held as they hold it in a fight. */
const FIRST: Readonly<Record<FirstSpecies, (frame: number) => Piece[]>> = {
	skeleton: (frame) => [
		bones(frame),
		{ ...asRows(RUSTY_BLADE), x: HANDS.right[0] - 2, y: HANDS.right[1] - 2 + frame },
	],
	archer: (frame) => [
		bones(frame),
		{ ...asRows(BOW), x: HANDS.right[0], y: HANDS.right[1] - 5 + frame },
	],
	bat: (frame) => [{ grid: BAT_FRAMES[frame]!, palette: BAT_PALETTES.common, x: 0, y: 0 }],
	guard: (frame) => [
		{
			palette: asRows(RUSTY_BLADE).palette,
			grid: pointUp(asRows(RUSTY_BLADE).grid),
			x: HANDS.left[0] - 2,
			y: HANDS.left[1] - 10 + frame,
		},
		bones(frame),
		{ ...asRows(BONE_SHIELD), x: 5, y: 10 + frame },
	],
};

/** Whether a species is drawn as a creature, with a pose for each thing it does. */
export function isCreature(species: FoeSpecies): species is CreatureId & FoeSpecies {
	return Object.hasOwn(CREATURES, species);
}

/** A foe in its common colors as it waits, facing whoever looks. */
export function likenessOf(species: FoeSpecies, frame = 0): Piece[] {
	if (!isCreature(species)) return FIRST[species as FirstSpecies](frame);
	let moment = momentOf("idle", frame, "down");
	return [{ ...drawCreature(CREATURES[species], moment, "common"), x: 0, y: 0 }];
}
