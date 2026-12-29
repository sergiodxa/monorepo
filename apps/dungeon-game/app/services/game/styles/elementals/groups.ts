/**
 * Where the elementals wait: each in the places that are like its element, alone and with one of those who live there, and
 * all of them in the Abyss, where opposites come together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../../types";
import type { Party, Stratum, StyleId } from "../../world/types";

import type { ELEMENTALS_SPECIES } from "./species";

/** An elemental. */
type Elemental = (typeof ELEMENTALS_SPECIES)[number];

/**
 * The elemental of each place that has one, and whom it comes with there. The first places of a stratum have none, since
 * who waits on its first three floors never changes.
 */
export const ELEMENTAL_OF: Readonly<
	Partial<Record<StyleId, { kind: Elemental; beside: FoeSpecies }>>
> = {
	catacombs: { kind: "wild-shadow", beside: "zombie" },
	mine: { kind: "wild-light", beside: "rock-worm" },
	labyrinth: { kind: "wild-earth", beside: "bull-devotee" },
	garden: { kind: "wild-earth", beside: "cactus" },
	aerie: { kind: "wild-air", beside: "harpy" },
	swamp: { kind: "wild-water", beside: "fishman" },
	temple: { kind: "wild-light", beside: "mosaic-guard" },
	reef: { kind: "wild-water", beside: "puffer" },
	fortress: { kind: "wild-fire", beside: "orc" },
	rivers: { kind: "wild-fire", beside: "magma-snail" },
	gate: { kind: "wild-shadow", beside: "succubus" },
	bronze: { kind: "wild-thunder", beside: "automaton" },
	castle: { kind: "wild-shadow", beside: "empty-armor" },
	crypt: { kind: "wild-ice", beside: "haunted-sword" },
	mountain: { kind: "wild-thunder", beside: "oni" },
	lair: { kind: "wild-ice", beside: "raven" },
};

/** The groups of the Abyss: each element with its opposite. */
const OPPOSITES: ReadonlyArray<readonly [Elemental, Elemental]> = [
	["wild-fire", "wild-ice"],
	["wild-earth", "wild-air"],
	["wild-water", "wild-thunder"],
	["wild-light", "wild-shadow"],
];

/** The groups of elementals of a floor by its style, with the floor of the stratum they are first met on. */
export function elementalsOn({ id, style }: Pick<Stratum, "id" | "style">): ReadonlyArray<Party> {
	if (id === "abyss") return OPPOSITES.map((species) => ({ from: 1, species }));
	let known = ELEMENTAL_OF[style];
	if (known === undefined) return [];
	let { beside, kind } = known;
	return [
		{ from: 4, species: [kind] },
		{ from: 5, species: [kind, beside] },
	];
}
