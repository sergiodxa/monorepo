/**
 * Where the ghosts wait: each where it fell, alone and with one of those who live there, and all of them in the Abyss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../../types";
import type { Party, Stratum, StyleId } from "../../world/types";

import type { GHOSTS_SPECIES } from "./species";

/** A ghost of this family. */
type Ghost = (typeof GHOSTS_SPECIES)[number];

/**
 * The ghost of each place that has one, and whom it comes with there. The first places of a stratum have none, since who
 * waits on its first three floors never changes.
 */
export const GHOST_OF: Readonly<Partial<Record<StyleId, { kind: Ghost; beside: FoeSpecies }>>> = {
	swamp: { kind: "castaway", beside: "fishman" },
	temple: { kind: "castaway", beside: "mummy" },
	reef: { kind: "castaway", beside: "jelly" },
	rivers: { kind: "cinder-ghost", beside: "ash-bird" },
	gate: { kind: "cinder-ghost", beside: "imp" },
	castle: { kind: "ghost-knight", beside: "empty-armor" },
	crypt: { kind: "ghost-knight", beside: "banshee" },
	lair: { kind: "ghost-knight", beside: "raven" },
};

/** The groups of the Abyss: the two whose elements undo each other, and the knight with the one from the sea. */
const DEEP: ReadonlyArray<Party> = [
	{ from: 1, species: ["castaway", "cinder-ghost"] },
	{ from: 1, species: ["ghost-knight", "castaway"] },
];

/** The groups of ghosts of a floor by its style, with the floor of the stratum they are first met on. */
export function ghostsOn({ id, style }: Pick<Stratum, "id" | "style">): ReadonlyArray<Party> {
	if (id === "abyss") return DEEP;
	let known = GHOST_OF[style];
	if (known === undefined) return [];
	let { beside, kind } = known;
	return [
		{ from: 4, species: [kind] },
		{ from: 5, species: [kind, beside] },
	];
}
