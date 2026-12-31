/**
 * The pictures of the enemies' pages, painted from the drawings the game plays with, so a new drawing
 * reaches the wiki without anybody exporting it. It works on plain numbers, on any runtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "~/app/services/game/types";
import type { Pixels } from "~/resources/art/sprite";

import { drawCreature, momentOf } from "~/resources/art/creatures/creature";
import { CREATURES } from "~/resources/art/creatures/index";
import { isCreature, likenessOf } from "~/resources/art/creatures/likeness";

import { paintLayers } from "./paint";

/** What an enemy is doing in a picture: waiting, or showing that an attack is on its way. */
export const POSTURES = ["rest", "signal"] as const;

/** One of the moments an enemy has a picture of. */
export type Posture = (typeof POSTURES)[number];

/** The moments an enemy has a picture of; the ones of the first floors only tremble before they attack. */
export function posturesOf(species: FoeSpecies): ReadonlyArray<Posture> {
	return isCreature(species) ? POSTURES : ["rest"];
}

/**
 * Paints an enemy in its common colors, as it looks when its fight begins. A posture it has no drawing
 * of its own for shows it at rest.
 */
export function drawPortrait(species: FoeSpecies, posture: Posture): Pixels {
	if (posture === "rest" || !isCreature(species)) return paintLayers(likenessOf(species));
	let moment = momentOf("signal", 1, "side");
	return paintLayers([{ bitmap: drawCreature(CREATURES[species], moment, "common"), x: 0, y: 0 }]);
}
