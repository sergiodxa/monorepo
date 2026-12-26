/**
 * The numbers of what the spells of darkness do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The mist: its radius before and after it grows, its time, its rhythm, and how fast it follows a foe. */
export const MIST = {
	radius: 40,
	wider: 54,
	time: 6,
	every: 0.8,
	chase: 36,
	ahead: 60,
	/** Seconds a foe goes on without seeing the character once it is out. */
	blinds: 0.35,
} as const;

/**
 * The eclipse: its time, its rhythm, what is left of the power of the foes' hits, and the shares of
 * damage and life of the burst it ends with, and the stamina its hits give back.
 */
export const ECLIPSE = {
	time: 6,
	every: 1,
	dims: { common: 0.65, boss: 0.85 },
	returns: { gives: "stamina", each: 4, most: 40 },
	burst: { power: 1.5, bite: 1.5 },
} as const;
