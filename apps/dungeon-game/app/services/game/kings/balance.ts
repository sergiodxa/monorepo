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

/** How far the cold of a king that chills reaches, in pixels, and the seconds it goes on slowing whoever leaves it. */
export const CHILL = { reach: 58, slow: 0.4 } as const;

/**
 * The coil of the lamia queen: the seconds it holds for at most, the ones between two squeezes, the power of each, and
 * the seconds she rests for once it is open.
 */
export const EMBRACE = { holds: 3.2, squeezes: 1, power: 0.4, rests: 1.8 } as const;

/** Where a king that owns no floor turns up: the first floor, the chance of each floor on each day, and how far before the stairs one that owns it stands. */
export const VISIT = { from: 4, chance: 0.05, before: 46 } as const;

/** How many hold each room of a floor a king has taken; a king that waits with more has as many more in each. */
export const GARRISON = { least: 3, most: 5 } as const;

/** What a king leaves besides a large crystal: a new piece of this rarity or better, and its gems. */
export const TRIBUTE = { luck: 1.8, least: "rare", gems: 1 } as const;

/**
 * How a slime king comes apart: how many times a common slime it is when whole and at its end, what its speed
 * and its power are multiplied by once nothing is left of it, and the slimes of each blow: one for each share
 * of the bar, none for less than `least` of it. `apart` and `ring` go in pixels for each time a common slime.
 */
export const MELTING = {
	largest: 3.2,
	least: 1.1,
	speed: 2.3,
	power: 0.55,
	sheds: { each: 0.08, least: 0.03, most: 3 },
	apart: 9,
	ring: { least: 16, each: 12.5 },
	body: 9,
} as const;

/** How large a slime that beat the character comes back as a king by its rank, as a share of the largest one, and the share of its life. */
export const CROWNED = [
	{ girth: 0.62, life: 0.6 },
	{ girth: 0.8, life: 0.8 },
	{ girth: 1, life: 1 },
] as const;
