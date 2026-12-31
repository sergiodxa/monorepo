/**
 * The ranks of what the character owns, and the colors that tell each one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The ranks, from the most common. */
export const RARITIES = [
	"common",
	"uncommon",
	"rare",
	"epic",
	"legendary",
	"mythic",
	"trophy",
	"set",
] as const;

/** One of the ranks. */
export type Rarity = (typeof RARITIES)[number];

/** The light, middle and dark of each rank. */
export const RARITY_COLORS: Readonly<
	Record<Rarity, readonly [light: string, middle: string, dark: string]>
> = {
	common: ["#b8b8c8", "#787890", "#484860"],
	uncommon: ["#b0f098", "#50b050", "#287038"],
	rare: ["#a0d8ff", "#4090e8", "#2850a0"],
	epic: ["#e8b0ff", "#a858e0", "#603098"],
	legendary: ["#fff0a0", "#f8a828", "#a85818"],
	mythic: ["#ffd0d0", "#f05068", "#982040"],
	trophy: ["#f0a878", "#b85c30", "#64301c"],
	set: ["#b8fff0", "#30c8b0", "#186c68"],
};
