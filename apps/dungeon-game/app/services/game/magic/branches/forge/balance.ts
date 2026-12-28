/**
 * The numbers of what the spells of the forge do. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The enchanted edge: how long it stays, before and after it lasts longer, the share of the armor its hits
 * ignore, and the seconds they burn once they do.
 */
export const EDGE = { time: 12, longer: 16, pierce: 0.3, burn: 1.5 } as const;

/**
 * The floating shield: how long it turns without a fight, what each hit of the weapon adds to that, the hits it stops
 * before and after there are two, how near a foe has to be to feel it, how fast it shoves one, and the
 * life its blow takes.
 */
export const FLOATING = {
	time: 14,
	each: 0.8,
	stops: 1,
	more: 2,
	near: 46,
	shove: 200,
	bite: 0.5,
} as const;

/**
 * The rain of swords: how many fall before and after there are more, how far from the middle before and after it
 * grows, the size of each, the seconds the first takes, and the ones from one to the next.
 */
export const RAIN = {
	count: 7,
	more: 11,
	spread: 32,
	wider: 44,
	radius: 20,
	fall: 0.28,
	between: 0.1,
	ahead: 60,
} as const;

/** The swords that stay in the floor: how far they cut, their time, their rhythm, and their shares of power and life. */
export const PLANTED = { radius: 15, time: 3, every: 0.6, power: 0.35, bite: 0.2 } as const;
