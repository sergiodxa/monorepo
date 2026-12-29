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

import { AERIE_CREATURES } from "./aerie/creatures";
import { BRONZE_CREATURES } from "./bronze/creatures";
import { BURROW_CREATURES } from "./burrow/creatures";
import { CASTLE_CREATURES } from "./castle/creatures";
import { CATACOMBS_CREATURES } from "./catacombs/creatures";
import { CAVES_CREATURES } from "./caves/creatures";
import { CRYPT_CREATURES } from "./crypt/creatures";
import { DRAGONS_CREATURES } from "./dragons/creatures";
import { ELEMENTALS_CREATURES } from "./elementals/creatures";
import { FORTRESS_CREATURES } from "./fortress/creatures";
import { GARDEN_CREATURES } from "./garden/creatures";
import { GATE_CREATURES } from "./gate/creatures";
import { GHOSTS_CREATURES } from "./ghosts/creatures";
import { GOLEMS_CREATURES } from "./golems/creatures";
import { LABYRINTH_CREATURES } from "./labyrinth/creatures";
import { LAIR_CREATURES } from "./lair/creatures";
import { LOOM_CREATURES } from "./loom/creatures";
import { MARSH_CREATURES } from "./marsh/creatures";
import { MINE_CREATURES } from "./mine/creatures";
import { MOUNTAIN_CREATURES } from "./mountain/creatures";
import { REEF_CREATURES } from "./reef/creatures";
import { RIVERS_CREATURES } from "./rivers/creatures";
import { SERPENTS_CREATURES } from "./serpents/creatures";
import { SLIMES_CREATURES } from "./slimes/creatures";
import { SWAMP_CREATURES } from "./swamp/creatures";
import { TEMPLE_CREATURES } from "./temple/creatures";
import { TRADES_CREATURES } from "./trades/creatures";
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
	...MOUNTAIN_CREATURES,
	...CASTLE_CREATURES,
	...GATE_CREATURES,
	...FORTRESS_CREATURES,
	...SERPENTS_CREATURES,
	...SWAMP_CREATURES,
	...AERIE_CREATURES,
	...GARDEN_CREATURES,
	...CATACOMBS_CREATURES,
	...BURROW_CREATURES,
	...DRAGONS_CREATURES,
	...CAVES_CREATURES,
	...WILD_CREATURES,
	...SLIMES_CREATURES,
	...ELEMENTALS_CREATURES,
	...GOLEMS_CREATURES,
	...GHOSTS_CREATURES,
	...TRADES_CREATURES,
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

/** What changes the look of each one, for those that have more than one. */
export const STYLE_CHANGES: Readonly<Record<StyleSpecies, ReadonlyArray<"phase" | "isBare">>> =
	each(({ isBared = false, phases = 1 }) => [
		...(phases > 1 ? (["phase"] as const) : []),
		...(isBared ? (["isBare"] as const) : []),
	]);

/** The monster of a style by its species, or null for any other. */
export function styleCreatureOf(species: FoeSpecies): StyleCreature | null {
	let known: Partial<Record<FoeSpecies, StyleCreature>> = STYLE_CREATURES;
	return known[species] ?? null;
}
