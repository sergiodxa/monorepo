/**
 * The numbers of what the spells of water do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The geyser: how far its water reaches before and after it grows, the seconds the floor bubbles first, and how
 * many burst, and how far apart, once multiplied.
 */
export const GEYSER = {
	radius: 27,
	wider: 36,
	warns: 0.6,
	ahead: 60,
	count: 3,
	apart: 100,
} as const;

/**
 * The tidal wave, a row of swells side by side: how many before and after it widens, the size of each and how far
 * apart they are, where they rise, how fast they go and for how long. A second wave leaves `again` seconds later.
 */
export const TIDE = {
	count: 5,
	more: 7,
	radius: 14,
	apart: 18,
	ahead: 16,
	speed: 150,
	time: 2.2,
	again: 0.9,
} as const;

/**
 * How a wave carries a foe: the least it has to give in to be thrown against a wall, how close that wall is, the
 * shares of the power and the life of that blow, and the seconds a carried foe has no feet on the floor.
 */
export const CRASH = { sways: 0.3, near: 13, power: 0.5, bite: 0.6, adrift: 0.15 } as const;
