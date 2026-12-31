/**
 * How many tiles of each kind the ground has, for whoever draws them and whoever picks one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How many tiles there are of each surface and of what is scattered over the grass. */
export const TOWN_VARIANTS = {
	grass: 4,
	dirt: 3,
	cobbles: 3,
	flowers: 4,
	glint: 3,
} as const;
