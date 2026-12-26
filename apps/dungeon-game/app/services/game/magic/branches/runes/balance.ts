/**
 * The numbers of what the spells of runes do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * What every rune on the floor shares: the seconds before it can go off, which are the ones it takes under a
 * foe, how near its middle a foe has to step, how long it waits, how many wait at once, and where it lands
 * without a foe: some way ahead with a tap, and from `near` to as far as it reaches once aimed.
 */
export const RUNES = {
	fuse: 0.5,
	touch: 15,
	waits: 40,
	most: 3,
	ahead: 50,
	near: 24,
} as const;

/** Blast Rune: how far its blast reaches, before and after it grows. */
export const BLAST = { radius: 28, wider: 38 } as const;

/**
 * Binding Rune: how far around it holds, before and after it grows, the seconds it holds, and the share of
 * its power and the wounds its chains take when they burst.
 */
export const BINDING = { radius: 30, wider: 40, hold: 2, breaks: 0.7, bite: 0.8 } as const;

/**
 * Runic Circle: its radius before and after it grows, its time, how often it hits whoever stays on it, and
 * the share of its power and the wounds of the burst it ends with.
 */
export const RING = { radius: 48, wider: 62, time: 7, every: 0.6, bursts: 1.5, bite: 1 } as const;

/**
 * The rune a roll leaves: the level a rune spell needs for it, how far it reaches, how many wait at once,
 * for how long, the wounds it takes, and its share of the power of a Blast Rune of the same level.
 */
export const TRACE = { level: 10, radius: 24, most: 2, waits: 10, bite: 0.5, power: 0.5 } as const;
