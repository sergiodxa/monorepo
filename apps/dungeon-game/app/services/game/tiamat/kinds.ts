/**
 * The five heads of Tiamat by name, in a file apart so the list of species can begin with nothing else loaded. Each one
 * fights, is wounded and is known by the bestiary on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Her heads, from the left of whoever looks at her to the right, in the order of the seals of her door. */
export const TIAMAT_HEADS = [
	"tiamat-red",
	"tiamat-blue",
	"tiamat-white",
	"tiamat-black",
	"tiamat-green",
] as const;

/** One of the heads of Tiamat. */
export type HeadSpecies = (typeof TIAMAT_HEADS)[number];

/** Whether a species is one of the heads of Tiamat, which never leave her lair. */
export function isHead(species: string): species is HeadSpecies {
	return (TIAMAT_HEADS as ReadonlyArray<string>).includes(species);
}
