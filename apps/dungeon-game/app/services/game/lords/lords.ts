/**
 * Every lord of an element by name. A new one is its file, its name in `kinds.ts`, its sanctuary in `balance.ts` and a
 * line here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Species } from "../foes/species";
import type { FoeSpecies } from "../types";

import type { LordSpecies } from "./kinds";
import type { Lord } from "./lord";

import { EREBUS } from "./erebus";
import { GNOME } from "./gnome";
import { IFRIT } from "./ifrit";
import { JOKUL } from "./jokul";
import { isLord, LORDS } from "./kinds";
import { LUCERO } from "./lucero";
import { RAIJU } from "./raiju";
import { SYLPH } from "./sylph";
import { UNDINE } from "./undine";

/** What each lord is. */
export const LORD_RECORDS: Readonly<Record<LordSpecies, Lord>> = {
	ifrit: IFRIT,
	gnome: GNOME,
	sylph: SYLPH,
	undine: UNDINE,
	jokul: JOKUL,
	raiju: RAIJU,
	erebus: EREBUS,
	lucero: LUCERO,
};

/** One field of every lord, by name, for a list of the game that goes by species. */
export function eachLord<Field extends keyof Lord>(field: Field): Record<LordSpecies, Lord[Field]> {
	let entries = LORDS.map((name) => [name, LORD_RECORDS[name][field]]);
	return Object.fromEntries(entries) as Record<LordSpecies, Lord[Field]>;
}

/** The numbers and the attacks of each lord. */
export const LORD_SPECIES: Readonly<Record<LordSpecies, Species>> = eachLord("species");

/** What a species is as a lord of an element, or null for any other. */
export function lordOf(species: FoeSpecies): Lord | null {
	return isLord(species) ? LORD_RECORDS[species] : null;
}
