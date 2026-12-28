/**
 * The numbers of what the spells of war do. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The battle cry: how far it is heard, how many blows it makes stronger, before and after there are more, the
 * seconds they can wait, the share of what its power has over 1 that each of them gains, the life each takes
 * besides, and what is left of the power of a hit on the character while some of them wait.
 */
export const CRY = {
	radius: 48,
	blows: 6,
	more: 8,
	time: 10,
	share: 0.9,
	bite: 0.5,
	steady: 0.7,
} as const;

/**
 * The banner: how near it somebody has to be, before and after it reaches further, its seconds, before and
 * after it lasts longer, how far ahead it lands,
 * the radians it goes to a side for whoever looks down, how far from there it hits, the share of its power that
 * every blow near it gains, and the stamina it gives the character each second once it does.
 */
export const BANNER = {
	radius: 58,
	wider: 76,
	time: 11,
	longer: 15,
	ahead: 24,
	aside: 1,
	lands: 32,
	gains: 0.4,
	stamina: 14,
} as const;

/**
 * The terror: how far it reaches, before and after it grows, how far ahead it opens, the seconds a foe runs
 * away, before and after they are more, and how far from the character it stops to tremble. `pierce` is the
 * share of its armor that a frightened foe forgets, `near` how close it has to pass to another one to
 * frighten it, and `passes` the share of its seconds left that the other one gets.
 */
export const TERROR = {
	radius: 50,
	wider: 66,
	ahead: 66,
	time: 4,
	longer: 5.5,
	far: 150,
	pierce: 0.3,
	near: 24,
	passes: 0.7,
} as const;
