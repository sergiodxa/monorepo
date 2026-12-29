/**
 * The lords of the elements by name, in a file apart so the list of species can begin with nothing else loaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every lord and lady, a new one always at the end. */
export const LORDS = [
	"ifrit",
	"gnome",
	"sylph",
	"undine",
	"jokul",
	"raiju",
	"erebus",
	"lucero",
] as const;

/** One of the lords of the elements. */
export type LordSpecies = (typeof LORDS)[number];

/** Whether a species rules an element, whose sanctuary it never leaves. */
export function isLord(species: string): species is LordSpecies {
	return (LORDS as ReadonlyArray<string>).includes(species);
}
