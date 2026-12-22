/**
 * The town wage level: what a job in the city pays as a share of what the same job pays in the
 * City of Buenos Aires. A new town pays less and rises toward the City's level only as it earns
 * it, through better-paid posts filled by qualified workers and a labour market short of hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

/**
 * The level a new town starts at: its basic posts pay about 0.65 of the basket of a family of
 * four, as the City's unregistered and self-employed workers earn at the median.
 */
export const START_LEVEL = 0.65;

/**
 * The average post pay, in multiples of the basic wage, at which a town's jobs earn the City's
 * level: a mix of jobs as qualified as the City's own. A town of workshops pays about 1.07.
 */
export const CITY_POST_PAY = 1.35;

/** The average post pay of a town of basic jobs, where the level earns nothing from its posts. */
export const TOWN_POST_PAY = 1.07;

/**
 * The share of the city's jobs that neither its residents nor the region's commuters fill at which
 * a short labour market has pushed pay all the way to the City's level.
 */
export const FULL_SCARCITY = 0.1;

/** How far the level may rise and fall in a month: pay rises over years and falls slower still. */
export const LEVEL_RISE_PER_MONTH = 0.005;
export const LEVEL_FALL_PER_MONTH = 0.0025;

/** What the city's labour market shows this month, the only inputs the level follows. */
export interface LevelInputs {
	/** The average post pay in multiples of the basic wage, with every post at what fills it. */
	postPay: number;
	/** The city's posts, and the residents and commuters from the region who fill them. */
	jobs: number;
	employed: number;
	inboundCommuters: number;
}

/**
 * The share of the way from the starting level to the City's that the city has earned: its posts'
 * pay above a town of basic jobs, and the share of its posts nobody fills; posts the region's
 * commuters fill leave pay where it is, so residents leaving raise nobody's wage.
 */
export function earnedShare(inputs: LevelInputs): number {
	let skill = (inputs.postPay - TOWN_POST_PAY) / (CITY_POST_PAY - TOWN_POST_PAY);
	let unfilled = inputs.jobs - inputs.employed - inputs.inboundCommuters;
	let scarcity = inputs.jobs <= 0 ? 0 : unfilled / inputs.jobs / FULL_SCARCITY;
	let earned = Math.max(skill, 0) + Math.max(scarcity, 0) * (1 - Math.max(skill, 0));
	return Math.min(1, Math.max(0, earned));
}

/** The level the city's labour market calls for. */
export function targetLevel(inputs: LevelInputs): number {
	return START_LEVEL + (1 - START_LEVEL) * earnedShare(inputs);
}

/** Next month's level: `current` moved toward `target` by at most a month's rise or fall. */
export function nextLevel(current: number, target: number): number {
	if (target > current) return Math.min(target, current + LEVEL_RISE_PER_MONTH);
	return Math.max(target, current - LEVEL_FALL_PER_MONTH);
}

/** This month's wage level: 1 in a game at the City's pay, the town's own level otherwise. */
export function wageLevel(world: World): number {
	if (world.data.config.settings.wageLevel !== "town") return 1;
	return world.data.wageLevel ?? START_LEVEL;
}

/**
 * The level the region around the city pays its commuters and offers those weighing a move: a
 * town's region pays what the town paid at its start, and the City's region pays the City's level.
 */
export function regionalLevel(world: World): number {
	return world.data.config.settings.wageLevel === "town" ? START_LEVEL : 1;
}

/**
 * A regional household's pay as a multiple of what it keeps after rent, tax and services: it keeps
 * about two thirds, so a lower wage level takes pay from it while its rent stays where it was.
 */
export const REGION_PAY_PER_KEPT = 1.5;

/**
 * What a household keeps a month in the region around the town, from `reference`, what it keeps
 * at the City's level: the region's pay falls with the town's starting level and its costs stay.
 */
export function regionalIncome(world: World, reference: number): number {
	return reference * (1 - (1 - regionalLevel(world)) * REGION_PAY_PER_KEPT);
}

/**
 * The share of their working days a town's workers lose to illness no clinic or ward treated,
 * which their pay leaves out; a game at the City's pay counts none.
 */
export function workdaysLost(world: World): number {
	if (world.data.config.settings.wageLevel !== "town") return 0;
	return world.data.stats.healthcare.workdaysLost ?? 0;
}
