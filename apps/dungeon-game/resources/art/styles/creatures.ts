/**
 * Every monster that came with a style, by species.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleSpecies } from "~/app/services/game/styles/species";
import type { FoeSpecies } from "~/app/services/game/types";

import type { CreatureDrawing } from "../creatures/creature";

import type { StyleCreature } from "./look";

import { BRONZE_CREATURES } from "./bronze/creatures";
import { CAVES_CREATURES } from "./caves/creatures";
import { CRYPT_CREATURES } from "./crypt/creatures";
import { LABYRINTH_CREATURES } from "./labyrinth/creatures";
import { LAIR_CREATURES } from "./lair/creatures";
import { LOOM_CREATURES } from "./loom/creatures";
import { MARSH_CREATURES } from "./marsh/creatures";
import { MINE_CREATURES } from "./mine/creatures";
import { REEF_CREATURES } from "./reef/creatures";
import { RIVERS_CREATURES } from "./rivers/creatures";
import { TEMPLE_CREATURES } from "./temple/creatures";
import { WILD_CREATURES } from "./wild/creatures";

/** The monsters of every style. */
const STYLE_CREATURES: Readonly<Record<StyleSpecies, StyleCreature>> = {
	...MINE_CREATURES,
	...LABYRINTH_CREATURES,
	...MARSH_CREATURES,
	...LOOM_CREATURES,
	...TEMPLE_CREATURES,
	...REEF_CREATURES,
	...RIVERS_CREATURES,
	...BRONZE_CREATURES,
	...CRYPT_CREATURES,
	...LAIR_CREATURES,
	...CAVES_CREATURES,
	...WILD_CREATURES,
};

/** One part of every monster, by species. */
function each<Part>(pick: (creature: StyleCreature) => Part): Readonly<Record<StyleSpecies, Part>> {
	let entries = Object.entries(STYLE_CREATURES).map(([id, creature]) => [id, pick(creature)]);
	return Object.fromEntries(entries) as Record<StyleSpecies, Part>;
}

/** The drawing of each one. */
export const STYLE_DRAWINGS: Readonly<Record<StyleSpecies, CreatureDrawing>> = each(
	({ drawing }) => drawing,
);

/** How high the head of each one is. */
export const STYLE_HEADS: Readonly<Record<StyleSpecies, number>> = each(({ head }) => head);

/** The monster of a style by its species, or null for any other. */
export function styleCreatureOf(species: FoeSpecies): StyleCreature | null {
	let known: Partial<Record<FoeSpecies, StyleCreature>> = STYLE_CREATURES;
	return known[species] ?? null;
}
