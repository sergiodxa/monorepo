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
	"golden-slime",
] as const;

/** A slime. */
export type SlimeSpecies = (typeof SLIMES_SPECIES)[number];
