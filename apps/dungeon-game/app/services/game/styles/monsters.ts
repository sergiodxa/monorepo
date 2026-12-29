/**
 * Every monster that came with a style, as one record, and how the rest of the game reads what it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

import type { Monster } from "./monster";
import type { StyleSpecies } from "./species";

import { AERIE_MONSTERS } from "./aerie/monsters";
import { BRONZE_MONSTERS } from "./bronze/monsters";
import { BURROW_MONSTERS } from "./burrow/monsters";
import { CASTLE_MONSTERS } from "./castle/monsters";
import { CATACOMBS_MONSTERS } from "./catacombs/monsters";
import { CAVES_MONSTERS } from "./caves/monsters";
import { CRYPT_MONSTERS } from "./crypt/monsters";
import { DRAGONS_MONSTERS } from "./dragons/monsters";
import { ELEMENTALS_MONSTERS } from "./elementals/monsters";
import { FORTRESS_MONSTERS } from "./fortress/monsters";
import { GARDEN_MONSTERS } from "./garden/monsters";
import { GATE_MONSTERS } from "./gate/monsters";
import { GHOSTS_MONSTERS } from "./ghosts/monsters";
import { GOLEMS_MONSTERS } from "./golems/monsters";
import { LABYRINTH_MONSTERS } from "./labyrinth/monsters";
import { LAIR_MONSTERS } from "./lair/monsters";
import { LOOM_MONSTERS } from "./loom/monsters";
import { MARSH_MONSTERS } from "./marsh/monsters";
import { MINE_MONSTERS } from "./mine/monsters";
import { MOUNTAIN_MONSTERS } from "./mountain/monsters";
import { REEF_MONSTERS } from "./reef/monsters";
import { RIVERS_MONSTERS } from "./rivers/monsters";
import { SERPENTS_MONSTERS } from "./serpents/monsters";
import { SLIMES_MONSTERS } from "./slimes/monsters";
import { SWAMP_MONSTERS } from "./swamp/monsters";
import { TEMPLE_MONSTERS } from "./temple/monsters";
import { TRADES_MONSTERS } from "./trades/monsters";
import { WILD_MONSTERS } from "./wild/monsters";

/** The monsters of every style by name. */
export const MONSTERS: Readonly<Record<StyleSpecies, Monster>> = {
	...MINE_MONSTERS,
	...LABYRINTH_MONSTERS,
	...MARSH_MONSTERS,
	...LOOM_MONSTERS,
	...TEMPLE_MONSTERS,
	...REEF_MONSTERS,
	...RIVERS_MONSTERS,
	...BRONZE_MONSTERS,
	...CRYPT_MONSTERS,
	...LAIR_MONSTERS,
	...MOUNTAIN_MONSTERS,
	...CASTLE_MONSTERS,
	...GATE_MONSTERS,
	...FORTRESS_MONSTERS,
	...SERPENTS_MONSTERS,
	...SWAMP_MONSTERS,
	...AERIE_MONSTERS,
	...GARDEN_MONSTERS,
	...CATACOMBS_MONSTERS,
	...BURROW_MONSTERS,
	...DRAGONS_MONSTERS,
	...CAVES_MONSTERS,
	...WILD_MONSTERS,
	...SLIMES_MONSTERS,
	...ELEMENTALS_MONSTERS,
	...GOLEMS_MONSTERS,
	...GHOSTS_MONSTERS,
	...TRADES_MONSTERS,
};

/** One field of every monster, by name, for a list of the game that goes by species. */
export function eachMonster<Field extends keyof Monster>(
	field: Field,
): Record<StyleSpecies, Monster[Field]> {
	let entries = Object.entries<Monster>(MONSTERS).map(([name, monster]) => [name, monster[field]]);
	return Object.fromEntries(entries) as Record<StyleSpecies, Monster[Field]>;
}

/** Whether a species has no stratum of its own, so nobody finds it among those of one. */
export function isRoaming(species: FoeSpecies): boolean {
	return monsterOf(species)?.roams !== undefined;
}

/** What a species is as a monster of a style, or null for one that came before them. */
export function monsterOf(species: FoeSpecies): Monster | null {
	let known: Partial<Record<FoeSpecies, Monster>> = MONSTERS;
	return known[species] ?? null;
}
