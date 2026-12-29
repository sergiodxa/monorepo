/**
 * The names of the slimes, which every list of species reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The slimes: the common one, the one of each style from the first floors to the last, and the golden one. */
export const SLIMES_SPECIES = [
	"slime",
	"yellow-slime",
	"brown-slime",
	"gray-slime",
	"crystal-slime",
	"sand-slime",
	"pink-slime",
	"sky-slime",
	"wine-slime",
	"indigo-slime",
	"olive-slime",
	"striped-slime",
	"rust-slime",
	"crimson-slime",
	"purple-slime",
	"orange-slime",
	"silk-slime",
	"blue-slime",
	"turquoise-slime",
	"coral-slime",
	"red-slime",
	"lava-slime",
	"bronze-slime",
	"white-slime",
	"clear-slime",
	"silver-slime",
	"black-slime",
	"shifting-slime",
	"golden-slime",
] as const;

/** A slime. */
export type SlimeSpecies = (typeof SLIMES_SPECIES)[number];

/** Whether a species is a slime of any variant. */
export function isSlime(species: string): species is SlimeSpecies {
	return (SLIMES_SPECIES as ReadonlyArray<string>).includes(species);
}
