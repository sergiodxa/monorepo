/**
 * The numbers of what the threads do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Web: how far each net reaches before and after it grows, how long it waits, how long it holds whoever
 * steps on it, how briefly a boss or one that fights alone, how long they stay slow once out of it, where it lands without a foe, and how many nets there
 * are once it is cast side by side, with the distance between two.
 */
export const WEB = {
	radius: 26,
	wider: 34,
	time: 7,
	longer: 12,
	hold: 1.3,
	brief: 0.5,
	slows: 0.5,
	ahead: 64,
	count: 3,
	apart: 46,
} as const;

/**
 * Tied Fates: how many foes it ties at first and later, how far from the first the others can be, how long
 * the threads last, the share of a wound that passes along them, the seconds before the same foe takes
 * another one that way, and what the rest take when one falls: the share of the spell's power, its wounds
 * and the seconds they are left open.
 */
export const FATES = {
	foes: 3,
	more: 5,
	reach: 96,
	time: 8,
	longer: 12,
	share: 0.5,
	every: 0.35,
	slows: 0.4,
	pull: { power: 0.6, bite: 0.8, stagger: 1 },
} as const;

/** What the spider leaves on the floor where it wraps a foe, once it has learned to. */
export const SILK = { radius: 24, time: 4, slows: 0.4 } as const;
