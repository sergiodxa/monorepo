/**
 * Every king by name, and the ones that can rule a floor. A new king is its file, its name in `kinds.ts`
 * and a line here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Species } from "../foes/species";
import type { FoeSpecies } from "../types";
import type { Stratum, StyleId } from "../world/types";

import { STYLES_OF } from "../world/types";

import type { KingSpecies } from "./kinds";
import type { King } from "./king";

import { GOBLIN_KING } from "./goblin-king";
import { HARPY_QUEEN } from "./harpy-queen";
import { IMP_KING } from "./imp-king";
import { isKing, KINGS } from "./kinds";
import { LAMIA_QUEEN } from "./lamia-queen";
import { LICH } from "./lich";
import { LIZARDMAN_KING } from "./lizardman-king";
import { ONI_KING } from "./oni-king";
import { ORC_KING } from "./orc-king";
import { RAT_KING } from "./rat-king";
import { SLIME_KING } from "./slime-king";
import { TOAD_KING } from "./toad-king";
import { TRITON_KING } from "./triton-king";
import { WASP_QUEEN } from "./wasp-queen";
import { WIGHT_KING } from "./wight-king";

/** What each king is. */
export const KING_RECORDS: Readonly<Record<KingSpecies, King>> = {
	"goblin-king": GOBLIN_KING,
	lich: LICH,
	"rat-king": RAT_KING,
	"slime-king": SLIME_KING,
	"wasp-queen": WASP_QUEEN,
	"toad-king": TOAD_KING,
	"triton-king": TRITON_KING,
	"orc-king": ORC_KING,
	"imp-king": IMP_KING,
	"wight-king": WIGHT_KING,
	"harpy-queen": HARPY_QUEEN,
	"lamia-queen": LAMIA_QUEEN,
	"lizardman-king": LIZARDMAN_KING,
	"oni-king": ONI_KING,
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

/** Whether a king lives on the floors of a stratum with a style; the one with no realm lives on all of them. */
function livesIn(name: KingSpecies, { rules, style }: Pick<Stratum, "rules" | "style">): boolean {
	let { strata, styles } = KING_RECORDS[name].realm;
	if (strata === undefined && styles === undefined) return true;
	return rules.some((rule) => strata?.includes(rule)) || styles?.includes(style) === true;
}

/**
 * The kings that can rule a floor of a stratum, by its rules and its style; in the Abyss, all of them. A style where
 * only the slime king lives is open to the kings of the rest of its stratum, so it can be anybody's.
 */
export function kingsIn(at: Pick<Stratum, "id" | "rules" | "style">): KingSpecies[] {
	if (at.id === "abyss") return [...KINGS];
	let own = KINGS.filter((name) => livesIn(name, at));
	if (own.length > 1) return own;
	let near = at.rules.flatMap((rule): ReadonlyArray<StyleId> => STYLES_OF[rule]);
	return KINGS.filter((name) => near.some((style) => livesIn(name, { rules: at.rules, style })));
}
