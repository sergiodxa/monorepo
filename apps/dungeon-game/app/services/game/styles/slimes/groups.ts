/**
 * Where the slimes wait: a floor has the common one and the one of its style, so many colors never have to be told apart
 * at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Party, Stratum, StyleId } from "../../world/types";

import { LAIR_STYLE } from "../../world/types";

import type { SlimeSpecies } from "./species";

/** The slime of each style, and the one of the whole Abyss. */
export const SLIME_OF: Readonly<Record<StyleId | "abyss", SlimeSpecies>> = {
	caves: "yellow-slime",
	burrow: "brown-slime",
	catacombs: "gray-slime",
	mine: "crystal-slime",
	labyrinth: "sand-slime",
	swamp: "olive-slime",
	serpents: "striped-slime",
	castle: "wine-slime",
	mountain: "indigo-slime",
	garden: "pink-slime",
	aerie: "sky-slime",
	fortress: "rust-slime",
	gate: "crimson-slime",
	forest: "purple-slime",
	marsh: "orange-slime",
	loom: "silk-slime",
	ruins: "blue-slime",
	temple: "turquoise-slime",
	reef: "coral-slime",
	forge: "red-slime",
	rivers: "lava-slime",
	bronze: "bronze-slime",
	frozen: "white-slime",
	crypt: "clear-slime",
	lair: "silver-slime",
	dragons: "shifting-slime",
	abyss: "black-slime",
};

/** The groups of slimes of a floor by its style, with the floor of the stratum they are first met on. */
export function slimesOn({ id, style }: Pick<Stratum, "id" | "style">): ReadonlyArray<Party> {
	let own = SLIME_OF[id === "abyss" && style !== LAIR_STYLE ? "abyss" : style];
	let pack = own === "silver-slime" ? [own, own] : [own];
	return [
		{ from: 1, species: ["slime", "slime"] },
		{ from: 1, species: pack },
		{ from: 2, species: [...pack, "slime"] },
	];
}
