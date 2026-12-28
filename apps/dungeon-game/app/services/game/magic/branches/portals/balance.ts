/**
 * The numbers of what the portals do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Seconds nothing hits the character for as they come out of a portal, the time to see what is around. */
export const ARRIVES = 0.3;

/**
 * Blink: how far it goes at first and once it grows, how near its line a foe is crossed, and what it does
 * around where the character comes out once it has learned to: how far, with a share of its power, and its wounds.
 */
export const BLINK = {
	reach: 64,
	further: 96,
	wide: 15,
	burst: { radius: 34, share: 0.6, bite: 0.7 },
} as const;

/**
 * Swap: how long the foe is left dazed, how long once the spell lasts more, how briefly a boss or one that
 * fights alone, how long those around it once the spell stuns, and how far around the foe others are hurt,
 * with a share of its power and its wounds.
 */
export const SWAP = {
	daze: 1.2,
	longer: 2,
	brief: 0.4,
	dazes: 0.9,
	burst: { radius: 34, share: 0.6, bite: 0.8 },
} as const;

/**
 * Two Doors: how near its middle a door takes whoever steps in, how far from the character the first opens, how far
 * the other one without a foe, the least there is between both, how long they stay open, how long a foe comes
 * out dazed and how long until a door takes it again, how long it is slowed, what coming out does to the foes
 * around, and how far the doors draw foes from, in pixels and in pixels each second.
 */
export const DOORS = {
	radius: 14,
	near: 30,
	ahead: 104,
	apart: 44,
	time: 8,
	longer: 12,
	daze: 1.2,
	brief: 0.4,
	again: 2.4,
	slows: 2,
	burst: { radius: 34, share: 0.5, bite: 0.6 },
	draws: { radius: 46, speed: 48 },
} as const;
