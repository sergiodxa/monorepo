/**
 * The numbers of what the spells of earth do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The splinters of a rock that bursts, which reach less and hurt less than fire. */
export const SPLINTERS = { radius: 28, share: 0.5, bite: 0.25 } as const;

/**
 * The spikes: how many rise before and after the line grows, the distance between two, the size of each,
 * and the seconds from one to the next.
 */
export const SPIKES = {
	count: 4,
	more: 6,
	apart: 21,
	radius: 14,
	rise: 0.12,
	between: 0.07,
} as const;
