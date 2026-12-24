/**
 * The pictures of the enemies' pages, painted from the drawings the game plays with, so a new drawing
 * reaches the wiki without anybody exporting it. It works on plain numbers, on any runtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FirstSpecies, FoeSpecies } from "~/app/services/game/types";
import type { Pixels } from "~/resources/art/sprite";
import type { CreatureId } from "~/resources/art/studio/sheet";

import { drawCreature, momentOf } from "~/resources/art/creatures/creature";
import { CREATURES } from "~/resources/art/creatures/index";
import { BAT_FRAMES, BAT_PALETTES, FOE_PALETTES, SKELETON_FRAMES } from "~/resources/art/foe";
import { BONE_SHIELD, BOW, RUSTY_BLADE } from "~/resources/art/item";

import type { Layer } from "./paint";

import { paintLayers } from "./paint";

/** What an enemy is doing in a picture: waiting, or showing that an attack is on its way. */
export const POSTURES = ["rest", "signal"] as const;

/** One of the moments an enemy has a picture of. */
export type Posture = (typeof POSTURES)[number];

/** Where a figure of the first floors holds its weapon, from the upper left corner of its body. */
const HANDS = { right: [14, 17], left: [2, 17] } as const;

/** A drawing turned to point up, for a blade held in front of the body. */
function pointUp(grid: ReadonlyArray<string>): string[] {
	return Array.from({ length: grid[0]!.length }, (_, y) =>
		Array.from(grid, (row) => row.at(-1 - y)!).join(""),
	);
}

/** The bones that archers, guards and skeletons share. */
const BONES: Layer = { grid: SKELETON_FRAMES[0]!, palette: FOE_PALETTES.common, x: 0, y: 0 };

/** The enemies put together from a body and what it carries, held as they hold it in the game. */
const FIRST: Readonly<Record<FirstSpecies, ReadonlyArray<Layer>>> = {
	skeleton: [BONES, { ...RUSTY_BLADE, x: HANDS.right[0] - 2, y: HANDS.right[1] - 2 }],
	archer: [BONES, { ...BOW, x: HANDS.right[0], y: HANDS.right[1] - 5 }],
	bat: [{ grid: BAT_FRAMES[0]!, palette: BAT_PALETTES.common, x: 0, y: 0 }],
	guard: [
		{
			palette: RUSTY_BLADE.palette,
			grid: pointUp(RUSTY_BLADE.grid),
			x: HANDS.left[0] - 2,
			y: HANDS.left[1] - 10,
		},
		BONES,
		{ ...BONE_SHIELD, x: 5, y: 10 },
	],
};

/** Whether a species is drawn as a creature, with a pose for each thing it does. */
function isCreature(species: FoeSpecies): species is CreatureId & FoeSpecies {
	return Object.hasOwn(CREATURES, species);
}

/** The moments an enemy has a picture of; the ones of the first floors only tremble before they attack. */
export function posturesOf(species: FoeSpecies): ReadonlyArray<Posture> {
	return isCreature(species) ? POSTURES : ["rest"];
}

/**
 * Paints an enemy in its common colors, as it looks when its fight begins. A posture it has no drawing
 * of its own for shows it at rest.
 */
export function drawPortrait(species: FoeSpecies, posture: Posture): Pixels {
	if (!isCreature(species)) return paintLayers(FIRST[species as FirstSpecies]);
	let moment = posture === "rest" ? momentOf("idle", 0, "down") : momentOf("signal", 1, "side");
	return paintLayers([{ ...drawCreature(CREATURES[species], moment, "common"), x: 0, y: 0 }]);
}
