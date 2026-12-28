/**
 * Where the slimes wait: a floor has the common one and the one of its style, so many colors never have to be told apart
 * at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Party, StyleId } from "../../world/types";

import type { SlimeSpecies } from "./species";

/** The slime of each style that has one. */
export const SLIME_OF: Readonly<Partial<Record<StyleId, SlimeSpecies>>> = {
	caves: "yellow-slime",
	burrow: "brown-slime",
	catacombs: "gray-slime",
	mine: "crystal-slime",
	labyrinth: "sand-slime",
};

/** The groups of slimes of a floor of a style, by the floor of the stratum they are first met on. */
export function slimesOn(style: StyleId): ReadonlyArray<Party> {
	let own = SLIME_OF[style];
	let common: Party = { from: 1, species: ["slime", "slime"] };
	if (own === undefined) return [common];
	return [common, { from: 1, species: [own] }, { from: 2, species: [own, "slime"] }];
}
