/**
 * The numbers of how foes live while nobody bothers them: how many rooms have somebody asleep or busy, and how often one
 * that practices strikes at the air.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How often the foes of a room are found asleep or busy, as shares of the rooms that can have it. */
export const LIFE = {
	rooms: 0.24,
	/** The share of those rooms where whoever can sleep does. */
	asleep: 0.5,
	/** How far apart two that talk or share a fire stand, in pixels. */
	beside: 26,
	/** The seconds between two blows of one that practices. */
	practice: 1.7,
} as const;
