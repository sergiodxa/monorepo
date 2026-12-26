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

/**
 * The earthquake: how far around the character the ground shakes before and after it grows, its time, its
 * rhythm, and the seconds each shake leaves a foe open.
 */
export const EARTHQUAKE = { radius: 58, wider: 76, time: 3, every: 0.6, opens: 0.4 } as const;

/**
 * The cracks an earthquake leaves around its middle: how many, how far out as a share of its radius, their
 * size, time and rhythm, and their shares of its damage and life.
 */
export const CRACKS = {
	count: 5,
	out: 0.62,
	radius: 18,
	time: 3,
	every: 0.5,
	power: 0.35,
	bite: 0.25,
} as const;
