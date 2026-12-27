/**
 * Every number of the companions hired at the Guild, gathered so playtesting changes them here: what they
 * cost, when they come, how they fight and what an opening is worth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The notice board: how many offer their company each day, at least and at most, of whom one at most brings
 * the news, and the days somebody who was carried home rests before offering it again.
 */
export const BOARD = { least: 3, most: 4, news: 1, rests: 2 } as const;

/**
 * The advance, in expeditions to the deepest floor reached, by the steps of trust from the first one; and the
 * share of the value of the crystals picked up that each companion keeps.
 */
export const PAY = { advance: [0.13, 0.12, 0.11, 0.1], share: 0.15 } as const;

/** The most companions at once, and how many more fighters fit beside the character, their allies included. */
export const PLACES = { companions: 2, all: 3 } as const;

/**
 * Trust: the trips finished together that bring each step after the first, and the floors walked that make
 * a trip count when it had no boss and no mission.
 */
export const TRUST = { trips: [2, 5, 10], floors: 3 } as const;

/** The words of the companions: seconds from one to the next, unless they cannot wait, and how long each stays. */
export const VOICE = { every: 20, lasts: 3.6 } as const;
