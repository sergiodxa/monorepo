/**
 * The numbers of a horde: how many come, how fast, how weak each one is and what they are worth, so a hall is
 * a place to fight a crowd rather than a hundred fights in a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How a horde comes: the foes standing at once, the ones it has in all with those each stratum adds, and the seconds before the first. */
export const HORDE = {
	most: 30,
	total: { least: 100, stratum: 10, most: 150 },
	begins: 1.2,
	/** Seconds between two groups, and the most that come in each. */
	every: 0.9,
	group: 6,
	/** Seconds the sign of each one shows before it comes out, and the ones it stands still after it. */
	sign: 1.1,
	stands: 0.5,
	/** How far from the character they come out, and from each other, in pixels. */
	near: 72,
	far: 210,
	apart: 18,
} as const;

/** What each foe of a horde is: its life in wounds, and how many are whole and strong, or shoot, one of every so many. */
export const CROWD = { life: 0.5, strong: 14, shooters: 0.15 } as const;

/**
 * How hard a horde presses on its first floor and from the one where it no longer grows: the share of the power of
 * its species each one hits with, and the least seconds between two attacks. Early armor wears out long before the last one.
 */
export const PRESSING = {
	floors: { from: 5, to: 20 },
	might: { first: 0.15, last: 0.45 },
	turns: { first: 0.9, last: 0.55 },
} as const;

/** What a horde leaves: one crystal of every so many foes, and the size of the one the last foe drops. */
export const HOARD = { every: 6, last: 2 } as const;
