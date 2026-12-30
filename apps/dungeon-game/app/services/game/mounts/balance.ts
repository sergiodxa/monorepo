/**
 * The numbers of riding: how fast a mount goes with each thing the character does on it, what moving
 * takes from its bar, and how many hits it bears. Times are seconds and distances art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Pixels per second of a mount, by what the character does on it. A blow slows it to what it slows someone on
 * foot, so a boss out of breath gets the same number of blows from both.
 */
export const RIDING_SPEED = { walk: 76, run: 138, swing: 20, charge: 42, drink: 40 } as const;

/** How much further a mount's dodge goes than a roll. */
export const LEAP = 1.12;

/**
 * The bar of a mount: how full it can be, what running takes each second and a dodge at once, the pause before
 * it returns, how fast it does with the character on it and off it, and what an empty one needs to run again.
 */
export const VIGOR = {
	full: 100,
	run: 9,
	dodge: 22,
	delay: 0.5,
	ridden: 20,
	resting: 40,
	rested: 18,
} as const;

/**
 * A shield on the back of a rider: how many times faster it wears there than in the hand. It stops what comes
 * from behind but the blows of strong foes and bosses, which need it raised.
 */
export const BACK_SHIELD = { wear: 2 } as const;

/** The first floor an animal waits on: the one after the first camp. */
export const MET_FROM = 4;

/** The hits that reach the rider before a mount runs away. */
export const HEARTS = 3;

/** How far a mount is heard at each gait, in pixels. */
export const HOOVES = { walk: 30, run: 95 } as const;
