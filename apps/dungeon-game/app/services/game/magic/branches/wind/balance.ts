/**
 * The numbers of what the spells of wind do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The whirlwind: its radius before and after it grows, its time, its rhythm, how fast it follows a foe,
 * how fast it drags whoever is inside to its middle, and how close it leaves them.
 */
export const WHIRLWIND = {
	radius: 42,
	wider: 58,
	time: 4,
	every: 0.5,
	chase: 40,
	ahead: 60,
	drags: 90,
	eye: 8,
} as const;

/** The hurricane: how far around the character it turns, its time, its rhythm, and the mana its hits give back. */
export const HURRICANE = {
	radius: 46,
	time: 6,
	every: 0.6,
	returns: { gives: "mana", each: 0.6, most: 10 },
} as const;

/** The two gales that leave a hurricane: the size, the speed and the share of its hits of each. */
export const GALE = { count: 2, apart: 40, radius: 24, time: 4, chase: 70, share: 0.6 } as const;
