/**
 * Every king by name, and the ones that can rule a floor. A new king is its file, its name in `kinds.ts`
 * and a line here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Species } from "../foes/species";
import type { FoeSpecies } from "../types";
import type { Stratum } from "../world/types";

import type { KingSpecies } from "./kinds";
import type { King } from "./king";

import { GOBLIN_KING } from "./goblin-king";
import { isKing, KINGS } from "./kinds";
import { LICH } from "./lich";
import { RAT_KING } from "./rat-king";
import { SLIME_KING } from "./slime-king";

/** What each king is. */
export const KING_RECORDS: Readonly<Record<KingSpecies, King>> = {
	"goblin-king": GOBLIN_KING,
	lich: LICH,
	"rat-king": RAT_KING,
	"slime-king": SLIME_KING,
};

/** One field of every king, by name, for a list of the game that goes by species. */
export function eachKing<Field extends keyof King>(field: Field): Record<KingSpecies, King[Field]> {
	let entries = KINGS.map((name) => [name, KING_RECORDS[name][field]]);
	return Object.fromEntries(entries) as Record<KingSpecies, King[Field]>;
}

/** The numbers and the attacks of each king. */
export const KING_SPECIES: Readonly<Record<KingSpecies, Species>> = eachKing("species");

/** What a species is as a king, or null for one that rules nobody. */
export function kingOf(species: FoeSpecies): King | null {
	return isKing(species) ? KING_RECORDS[species] : null;
}

/** The kings that can rule a floor of a stratum, by its rules and its style; in the Abyss, all of them. */
export function kingsIn({
	id,
	rules,
	style,
}: Pick<Stratum, "id" | "rules" | "style">): KingSpecies[] {
	if (id === "abyss") return [...KINGS];
	return KINGS.filter((name) => {
		let { strata, styles } = KING_RECORDS[name].realm;
		if (strata === undefined && styles === undefined) return true;
		return rules.some((rule) => strata?.includes(rule)) || styles?.includes(style) === true;
	});
}
