/**
 * Where the golems wait: each among what it is made of, alone and with one of those who live there, and all of them in the
 * Abyss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../../types";
import type { Party, Stratum, StyleId } from "../../world/types";

import type { GOLEMS_SPECIES } from "./species";

/** A golem of this family. */
type Golem = (typeof GOLEMS_SPECIES)[number];

/**
 * The golem of each place that has one, and whom it comes with there. The first places of a stratum have none, since who
 * waits on its first three floors never changes.
 */
export const GOLEM_OF: Readonly<Partial<Record<StyleId, { kind: Golem; beside: FoeSpecies }>>> = {
	burrow: { kind: "mud-golem", beside: "kobold" },
	mine: { kind: "crystal-golem", beside: "muki" },
	marsh: { kind: "mud-golem", beside: "toad" },
	swamp: { kind: "mud-golem", beside: "lizardman" },
	temple: { kind: "crystal-golem", beside: "mummy" },
	bronze: { kind: "iron-golem", beside: "bronze-owl" },
	fortress: { kind: "iron-golem", beside: "orc-crossbow" },
	castle: { kind: "iron-golem", beside: "dark-mage" },
	crypt: { kind: "crystal-golem", beside: "haunted-sword" },
};

/** The groups of the Abyss: the one that breaks before the one that does not, and the soft one with the one of stone. */
const DEEP: ReadonlyArray<Party> = [
	{ from: 1, species: ["iron-golem", "crystal-golem"] },
	{ from: 1, species: ["golem", "mud-golem"] },
];

/** The groups of golems of a floor by its style, with the floor of the stratum they are first met on. */
export function golemsOn({ id, style }: Pick<Stratum, "id" | "style">): ReadonlyArray<Party> {
	if (id === "abyss") return DEEP;
	let known = GOLEM_OF[style];
	if (known === undefined) return [];
	let { beside, kind } = known;
	return [
		{ from: 4, species: [kind] },
		{ from: 5, species: [kind, beside] },
	];
}
