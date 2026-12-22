/**
 * The city's eight social classes: what each earns in basic baskets, the share of a home's rent
 * it carries, how the game's housing pressure setting turns rent burden into moves, and the
 * integer arithmetic that keeps class counts a split of the population.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GameSettings } from "./settings";

import { splitByProfile } from "./demography";

/** Every class, poorest first; a count per class is indexed in this order. */
export const SOCIAL_CLASSES = [
	"extreme-lower",
	"lower",
	"working",
	"lower-middle",
	"middle",
	"upper-middle",
	"new-rich",
	"traditional",
] as const;

/** One of the eight social classes. */
export type SocialClass = (typeof SOCIAL_CLASSES)[number];

/**
 * A household's monthly income in each class, in basic baskets: the middle of the class's band,
 * and for the two upper classes the income their wealth and businesses bring.
 */
export const CLASS_INCOME: ReadonlyArray<number> = [0.35, 0.77, 1.3, 2, 3.5, 8, 18, 18];

/**
 * The share of a dwelling's rent a household of each class carries: the two poorest classes live
 * in rooms of homes shared with other households, and the working class in the smaller units,
 * so the cheapest flat stays within its reach in a city where every street is well placed.
 */
export const RENT_SHARE: ReadonlyArray<number> = [1 / 3, 1 / 2, 3 / 4, 1, 1, 1, 1, 1];

/**
 * The share of each class's pupils and patients who choose a private school or clinic when one
 * is within reach and affordable: none for the two poorest classes, all for the two richest.
 */
export const PRIVATE_SERVICE_SHARE: ReadonlyArray<number> = [0, 0, 0.15, 0.3, 0.5, 0.9, 1, 1];

/** Basic baskets one month's wage buys: the basket a household needs costs one full wage. */
export const BASKET_WAGES = 1;

/**
 * Households by class in the City of Buenos Aires in the second quarter of 2026, the starting and
 * arrival mix until a scenario gives its own: the City statistics office's income strata, with
 * its middle and top strata split across classes 4–8 as the decision record explains.
 */
export const BUENOS_AIRES_MIX: ReadonlyArray<number> = [
	0.045, 0.128, 0.186, 0.208, 0.327, 0.087, 0.01, 0.009,
];

/** How rent burden moves households under one setting of `housingPressure`. */
export interface HousingPressure {
	/** Rent burden above which a household looks to move. */
	stretched: number;
	/** Rent burden above which a household cannot pay. */
	unable: number;
	/** The highest burden a household accepts when no home under `affordable` is in reach. */
	fallback: number;
	/** Shares of stretched and unable households that look to move each month. */
	moving: { stretched: number; unable: number };
	/** The most the rent level rises when no home stands vacant, as a share. */
	scarcity: number;
	/** The most the rent level falls when a fifth of the homes stand vacant, as a share. */
	slack: number;
}

/** The burden a household aims for when it chooses a home. */
export const AFFORDABLE_BURDEN = 0.3;

/** Peak-hour minutes from home to work a household accepts, then the most it settles for. */
export const REACH_MINUTES = 45;
export const FAR_REACH_MINUTES = 75;

/** Vacancy at which the rent level stops rising. */
export const HEALTHY_VACANCY = 0.05;

/** Each `housingPressure` setting's rules; `off` moves nobody and keeps rents at their level. */
export const HOUSING_PRESSURE: Readonly<Record<GameSettings["housingPressure"], HousingPressure>> =
	{
		full: {
			stretched: 0.3,
			unable: 0.5,
			fallback: 0.4,
			moving: { stretched: 0.05, unable: 0.2 },
			scarcity: 0.5,
			slack: 0.3,
		},
		soft: {
			stretched: 0.4,
			unable: 0.65,
			fallback: 0.5,
			moving: { stretched: 0.025, unable: 0.1 },
			scarcity: 0.25,
			slack: 0.15,
		},
		off: {
			stretched: Infinity,
			unable: Infinity,
			fallback: Infinity,
			moving: { stretched: 0, unable: 0 },
			scarcity: 0,
			slack: 0,
		},
	};

/** A class's household income in a month, in currency units. */
export function classIncome(wage: number, index: number): number {
	return (CLASS_INCOME[index] ?? 0) * BASKET_WAGES * wage;
}

/** Vacancy at which the rent level reaches its lowest, a city with a fifth of its homes empty. */
export const SLACK_VACANCY = 0.2;

/**
 * The rent level's market multiple: up to 1 + `scarcity` with no home vacant, 1 at 5% of the
 * city's dwellings vacant, and down to 1 − `slack` at a fifth vacant, so a city losing people
 * gets cheaper until its homes fill again.
 */
export function scarcityMultiple(vacancy: number, scarcity: number, slack = 0): number {
	if (vacancy <= HEALTHY_VACANCY) return 1 + scarcity * (1 - vacancy / HEALTHY_VACANCY);
	let empty = Math.min(1, (vacancy - HEALTHY_VACANCY) / (SLACK_VACANCY - HEALTHY_VACANCY));
	return 1 - slack * empty;
}

/** How far the scarcity multiple may rise and fall in a month, so rents follow the market slowly. */
export const SCARCITY_RISE_PER_MONTH = 0.02;
export const SCARCITY_FALL_PER_MONTH = 0.05;

/**
 * How far the multiple may fall in a month below the level itself: two points, so a city
 * emptying out takes over a year to reach its floor and never swings between empty and full.
 */
export const SLACK_FALL_PER_MONTH = 0.02;

/**
 * Today's scarcity multiple: yesterday's moved toward the one `vacancy` calls for, by at most a
 * day's share of the monthly rise or fall, so a city that fills up sees rents climb over years.
 */
export function easedScarcity(
	previous: number,
	vacancy: number,
	scarcity: number,
	days: number,
	slack = 0,
): number {
	let target = scarcityMultiple(vacancy, scarcity, slack);
	if (target > previous) return Math.min(target, previous + (SCARCITY_RISE_PER_MONTH * days) / 30);
	if (previous > 1) return Math.max(target, 1, previous - (SCARCITY_FALL_PER_MONTH * days) / 30);
	return Math.max(target, previous - (SLACK_FALL_PER_MONTH * days) / 30);
}

/** `total` people split across the classes by `mix`, summing to it exactly. */
export function splitByClass(total: number, mix: ReadonlyArray<number>): number[] {
	return splitByProfile(Math.max(0, total), mix);
}

/**
 * Brings class counts to `total` in place: adds the difference by `mix` when short, and takes it
 * proportionally to who is there when over, so no count goes negative and their sum is `total`.
 */
export function reconcileClasses(classes: number[], total: number, mix: ReadonlyArray<number>) {
	let current = classes.reduce((sum, count) => sum + count, 0);
	if (current < total) {
		for (let [index, count] of splitByClass(total - current, mix).entries()) {
			classes[index] = (classes[index] ?? 0) + count;
		}
		return;
	}
	if (current > total) {
		let taken = splitByProfile(current - total, classes);
		for (let [index, count] of taken.entries()) {
			classes[index] = Math.max(0, (classes[index] ?? 0) - count);
		}
	}
}

/** An empty count per class. */
export function noClasses(): number[] {
	return SOCIAL_CLASSES.map(() => 0);
}
