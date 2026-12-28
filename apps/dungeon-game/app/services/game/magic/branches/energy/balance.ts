/**
 * The numbers of what the spells of energy do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The beam: half of its width before and after it grows, where it leaves the character, its rhythm, the time it
 * takes to go out, the radians each second it turns, and how much further it goes off the first wall. A tap
 * is worth `least` seconds of it, and it asks for its whole wait once held for `full`.
 */
export const BEAM = {
	radius: 9,
	wider: 14,
	from: 9,
	every: 0.2,
	fades: 0.1,
	turns: 9,
	bounce: 120,
	least: 0.3,
	full: 2.5,
} as const;

/**
 * Overflow: how far it reaches before and after it grows, and what its strength is multiplied by with next to
 * nothing in the bar of mana as it is cast and with a full one.
 */
export const OVERFLOW = { radius: 58, wider: 76, empty: 0.7, full: 1.5 } as const;

/** The second wave of an overflow: the seconds until it comes and its share of the first. */
export const SURGE = { after: 0.55, share: 0.6 } as const;
