/**
 * The numbers of what the spells of ice do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The blizzard: its radius before and after it grows, its time, its rhythm, and how fast it follows a foe. */
export const BLIZZARD = {
	radius: 36,
	wider: 50,
	time: 4.5,
	every: 0.45,
	chase: 40,
	ahead: 60,
} as const;

/**
 * The ice prison: how close a foe has to be to its center, how long it holds, how far the ice breaks
 * before and after it explodes, and how many foes it closes on, and how far apart, once multiplied.
 */
export const PRISON = {
	radius: 18,
	hold: 2,
	closing: 0.5,
	explodes: 40,
	ahead: 60,
	count: 3,
	apart: 90,
} as const;
