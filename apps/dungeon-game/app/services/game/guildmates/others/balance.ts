/**
 * Every number of the other adventurers met below, gathered so playtesting changes them here: how often each
 * meeting comes, how long until the next one, and what helping somebody is worth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * How likely each meeting is on a floor walked for the first time in a day. One roll decides between the three, so
 * a floor never has two.
 */
export const CHANCES = { hurt: 0.06, fight: 0.07, trace: 0.14 } as const;

/** The deepest floor the character has to have reached for each one, and the first floor it happens on. */
export const FROM = {
	hurt: { deepest: 4, floor: 2 },
	fight: { deepest: 3, floor: 2 },
	trace: { deepest: 2, floor: 1 },
} as const;

/** The days from one meeting to the next of its kind, so each stays something to talk about. */
export const RESTS = { hurt: 4, fight: 2, trace: 1 } as const;

/** The points of reputation for helping somebody in a fight, and for bringing somebody hurt home. */
export const EARNS = { fight: 1, home: 3 } as const;

/**
 * Somebody already fighting: the foes a room has to have for it, the seconds with nobody left to fight before they
 * lower their weapon, and the ones they stay to talk. `life` multiplies what they stand, since they fight alone.
 */
export const FIGHT = { least: 2, most: 6, ends: 0.8, stays: 4.5, life: 1.8 } as const;

/** How many people the character has met below are kept in mind to talk about it later. */
export const TALKS = 6;
