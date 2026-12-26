/**
 * The numbers of what the spells of fire do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The wall of flames: how far ahead it rises without a foe to rise on, half of its length before and after it grows, half of its
 * thickness, how long it burns, and the time between two hits on the same foe.
 */
export const WALL = { ahead: 38, half: 26, longer: 42, thick: 9, time: 4.5, every: 0.5 } as const;

/** The meteor: the time it takes to fall, its explosion, and where and when the other two land. */
export const METEOR = {
	fall: 0.7,
	radius: 42,
	ahead: 70,
	count: 3,
	apart: 46,
	between: 0.25,
} as const;
