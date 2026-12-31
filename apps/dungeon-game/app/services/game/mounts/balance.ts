/**
 * The numbers of riding: how fast a mount goes with each thing the character does on it, what moving
 * takes from its bar, and how many hits it bears. Times are seconds and distances art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MountId } from "./kinds";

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

/** The hits that reach the rider before the capybara runs away. */
export const HEARTS = 3;

/** What an animal is good at, and what it pays for it. */
export interface Traits {
	/** Pixels per second at a run. */
	run: number;
	/** How full its bar can be. */
	vigor: number;
	/** The hits that reach its rider before it runs away. */
	hearts: number;
}

/** What tells each animal from the rest. The capybara is the measure of all of them. */
export const TRAITS = {
	capybara: { run: RIDING_SPEED.run, vigor: VIGOR.full, hearts: HEARTS },
	hare: { run: 158, vigor: 75, hearts: 2 },
	armadillo: { run: 124, vigor: 145, hearts: 4 },
} as const satisfies Readonly<Record<MountId, Traits>>;

/** The animals of each stratum of the dungeon, from the first one down. The capybara waits in any of them. */
export const PAIRS: ReadonlyArray<ReadonlyArray<MountId>> = [["hare", "armadillo"]];

/** How many of the common floors have an animal, once the character rides the capybara. */
export const MET_ON = 0.4;

/**
 * How a hare is caught. It starts when somebody comes this near, dashes, and stops to breathe a little longer each
 * time, which is when it is within reach. After this many seconds, or once left alone, it is gone. It keeps an `edge`
 * from the sides of its room, away from the doors.
 */
export const HARE = {
	near: 72,
	speed: 210,
	dash: 0.5,
	tires: 0.07,
	patience: 45,
	edge: 40,
	least: 30,
} as const;

/**
 * How an armadillo opens, with no foe left in its room: after some seconds with somebody this near who neither
 * runs nor strikes. Whoever goes further than `far` finds it shut again.
 */
export const ARMADILLO = { near: 44, far: 96, wait: 2 } as const;

/** How far a mount is heard at each gait, in pixels. */
export const HOOVES = { walk: 30, run: 95 } as const;

/**
 * How the animals live at the ranch: pixels per second of each at a walk and at a run, how often it runs, and the
 * seconds it rests. `together` is how often one goes `beside` another, `space` what they leave between them to each side and before, and
 * one stays still while the character is as near as `heeds` and for the seconds of `stays` after.
 */
export const GRAZING = {
	walk: { capybara: 16, hare: 30, armadillo: 13 },
	run: { capybara: 34, hare: 105, armadillo: 28 },
	runs: { capybara: 0.05, hare: 0.6, armadillo: 0.1 },
	rest: {
		capybara: { from: 3, to: 9 },
		hare: { from: 1, to: 4 },
		armadillo: { from: 1.5, to: 5 },
	},
	together: 0.45,
	beside: 42,
	space: { across: 40, down: 17 },
	heeds: 34,
	stays: 1,
	longest: 12,
} as const satisfies Readonly<
	Record<"walk" | "run" | "runs", Record<MountId, number>> & {
		rest: Record<MountId, { from: number; to: number }>;
		space: { across: number; down: number };
	} & Record<"together" | "beside" | "heeds" | "stays" | "longest", number>
>;
