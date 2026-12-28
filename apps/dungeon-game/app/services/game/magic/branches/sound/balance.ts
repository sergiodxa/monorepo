/**
 * The numbers of what the spells of sound do. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The walls an echo comes back from, before and after it bounces once more. */
export const ECHO = { bounces: 2, more: 3 } as const;

/**
 * A boom: how far it reaches, before and after it grows, how long it takes to burst, how long after it the second
 * one does, and the share of the power of that one.
 */
export const BOOM = { radius: 46, wider: 62, falls: 0.08, again: 0.55, share: 0.6 } as const;

/**
 * Resonance: how far it reaches and how long it stays, before and after each grows. A blow rings on the others with
 * a share of its wounds, up to a limit, when it is not too light and its foe has been quiet for a moment; a ring
 * stuns the same foe only every few seconds. The last burst adds up the blows it heard, up to a limit.
 */
export const RESONANCE = {
	radius: 62,
	wider: 82,
	time: 8,
	longer: 11,
	share: 0.55,
	most: 0.8,
	least: 0.12,
	every: 0.25,
	stuns: 2.5,
	burst: { each: 0.12, least: 0.4, most: 1.4 },
} as const;
