/**
 * Every monster that came with a style, as one record, and how the rest of the game reads what it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

import type { Monster } from "./monster";
import type { StyleSpecies } from "./species";

import { BRONZE_MONSTERS } from "./bronze/monsters";
import { CAVES_MONSTERS } from "./caves/monsters";
import { CRYPT_MONSTERS } from "./crypt/monsters";
import { LABYRINTH_MONSTERS } from "./labyrinth/monsters";
import { LAIR_MONSTERS } from "./lair/monsters";
import { LOOM_MONSTERS } from "./loom/monsters";
import { MARSH_MONSTERS } from "./marsh/monsters";
import { MINE_MONSTERS } from "./mine/monsters";
import { REEF_MONSTERS } from "./reef/monsters";
import { RIVERS_MONSTERS } from "./rivers/monsters";
import { TEMPLE_MONSTERS } from "./temple/monsters";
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
	...CAVES_MONSTERS,
	...WILD_MONSTERS,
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
