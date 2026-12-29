/**
 * The kings and queens of the dungeon by name, in a file apart so the list of species can
 * begin with nothing else loaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every king and queen, a new one always at the end. */
export const KINGS = [
	"goblin-king",
	"lich",
	"rat-king",
	"slime-king",
	"wasp-queen",
	"toad-king",
	"triton-king",
	"orc-king",
	"imp-king",
	"wight-king",
	"harpy-queen",
	"lamia-queen",
	"lizardman-king",
	"oni-king",
] as const;

/** One of the kings. */
export type KingSpecies = (typeof KINGS)[number];

/** Whether a species rules others, whom it calls in a fight. */
export function isKing(species: string): species is KingSpecies {
	return (KINGS as ReadonlyArray<string>).includes(species);
}
