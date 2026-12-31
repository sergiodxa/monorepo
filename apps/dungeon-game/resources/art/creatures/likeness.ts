/**
 * What each foe looks like while it waits, as drawings laid over each other, for whatever shows one outside
 * a room. The ones of the first floors are put together from a body and what it carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FirstSpecies, FoeSpecies } from "~/app/services/game/types";

import type { Art } from "../bitmap";
import type { CreatureId } from "../studio/sheet";

import { flatOf } from "../bitmap";
import { BAT_FRAMES } from "../foe/bat";
import { SKELETON } from "../foe/skeleton";
import { BONE_SHIELD, BOW, RUSTY_BLADE } from "../item";
import { asRows } from "../rows";

import { drawCreature, momentOf, POSES } from "./creature";

import { CREATURES } from "./index";

/** A drawing and the place of its upper left corner. */
export type Piece = Art & { x: number; y: number };

/** How many frames a foe that waits has, and how many of them show each second. */
export const WAITING = POSES.idle;

/** Where a figure of the first floors holds its weapon, from the upper left corner of its body. */
const HANDS = { right: [14, 17], left: [2, 17] } as const;

/** The blade of a guard, turned to point up in front of its body. */
const RAISED_BLADE = flatOf(RUSTY_BLADE).rotate(270);

/** The bones that archers, guards and skeletons share, a pixel lower in the second frame. */
function bones(frame: number): Piece {
	return { bitmap: SKELETON.frame(frame === 0 ? "stand" : "sunk"), x: 0, y: 0 };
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
	bat: (frame) => [{ bitmap: BAT_FRAMES[frame]!, x: 0, y: 0 }],
	guard: (frame) => [
		{
			bitmap: RAISED_BLADE,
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
	return [{ bitmap: drawCreature(CREATURES[species], moment, "common"), x: 0, y: 0 }];
}
