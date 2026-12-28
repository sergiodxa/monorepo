/**
 * The numbers every king shares: the servants it keeps, how it stays behind them, what it leaves, and
 * how often one turns up or takes a floor. What only one of them does is in its own file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Who serves a king: the most at once, the ones that wait with it, and how far behind them it stays, in
 * pixels: nearer than `near` it backs away, further than `far` it comes closer, and `behind` is its place.
 */
export const COURT = { most: 10, waits: 3, near: 84, far: 150, behind: 42 } as const;

/** Seconds a king that is alone runs before it stops to breathe, and the ones it stands open then. */
export const FLIGHT = { runs: 2.6, breath: 1.7 } as const;

/** Seconds a king whose call was cut short stands open, and the ones it waits to call again. */
export const CUT = { open: 1.4, again: 7 } as const;

/** Where a king that owns no floor turns up: the first floor, the chance of each floor on each day, and how far before the stairs one that owns it stands. */
export const VISIT = { from: 4, chance: 0.05, before: 46 } as const;

/** What a king leaves besides a large crystal: a new piece of this rarity or better, and its gems. */
export const TRIBUTE = { luck: 1.8, least: "rare", gems: 1 } as const;
