/**
 * What the city's jobs pay. Each building type's posts ask for qualifications; residents who
 * hold one fill the posts that need it, best-paid first, and a post pays the qualification it
 * uses, so incomes rise with better jobs and the people to fill them, never with schools alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { AGE_BANDS } from "./demography";
import { QUALIFICATION_ORDER, QUALIFICATIONS, satisfies } from "./qualifications";
import { constructionFigures } from "./technology";
import { wageLevel } from "./wage-level";

/**
 * The basic wage as a share of `prices.wage`: a growing city with the starting qualifications
 * pays jobs 1.07 basic wages on average, so its wage bill stays what flat wages paid.
 */
export const WAGE_SCALE = 0.936;

/** A month's pay in the city, as multiples of the basic wage. */
export interface WageRates {
	/** The average multiple a building type's jobs pay, for every type with posts. */
	byType: Map<string, number>;
	/** The multiple a local job pays, averaged over every job in the city. */
	average: number;
	/** Workers holding a qualification some post asks for who work in posts that need less. */
	unused: Record<string, number>;
	/** Posts asking for each qualification, and how many of them a holder of it fills. */
	posts: Record<string, PostCount>;
}

/** A qualification's posts across the city, in whole workers. */
export interface PostCount {
	asked: number;
	filled: number;
}

/** The pay of a city with flat wages: every job pays the basic wage. */
const FLAT: WageRates = { byType: new Map(), average: 1, unused: {}, posts: {} };

/**
 * This month's pay: the posts every building's workers fill, matched to the qualifications the
 * city's workers hold. A post nobody qualified fills is taken by someone holding less, who earns
 * by what they hold. A game on flat wages pays every job the basic wage.
 */
export function wageRates(world: World): WageRates {
	if (world.data.config.settings.wages !== "qualified") return FLAT;
	let posts = postsByQualification(world);
	if (posts.size === 0) return FLAT;
	let pools = workerPools(world);
	let rates = new Map<string, number>();
	let ordered = [...posts.keys()].sort((a, b) => factorOf(b) - factorOf(a));
	let filled = new Map<string, number>();
	let substituted = new Map<string, number>();
	let substitutePay = new Map<string, number>();
	for (let step of fillingSteps(ordered)) {
		let need = (posts.get(step.required) ?? 0) - (filled.get(step.required) ?? 0);
		let taken = 0;
		for (let held of step.holders) {
			if (taken >= need) break;
			let take = Math.min(need - taken, pools.get(held) ?? 0);
			pools.set(held, (pools.get(held) ?? 0) - take);
			taken += take;
			if (step.substitute) {
				substituted.set(step.required, (substituted.get(step.required) ?? 0) + take);
				let pay = substitutePay.get(step.required) ?? 0;
				substitutePay.set(step.required, pay + take * factorOf(held));
			}
		}
		filled.set(step.required, (filled.get(step.required) ?? 0) + taken);
	}
	for (let required of ordered) {
		let need = posts.get(required) ?? 0;
		let got = filled.get(required) ?? 0;
		let factor = factorOf(required);
		let below = Math.min(factor, belowFactor(pools, factor));
		let stand = substituted.get(required) ?? 0;
		let paid = (got - stand) * factor + (substitutePay.get(required) ?? 0) + (need - got) * below;
		rates.set(required, need <= 0 ? factor : paid / need);
	}
	let byType = typeFactors(world, rates);
	let counts: Record<string, PostCount> = {};
	for (let required of ordered) {
		let asked = Math.round(posts.get(required) ?? 0);
		counts[required] = { asked, filled: Math.min(asked, Math.round(filled.get(required) ?? 0)) };
	}
	return {
		byType,
		average: averageFactor(world, byType),
		unused: unusedHolders(pools, posts),
		posts: counts,
	};
}

/**
 * The secondary tracks that take a post its own holders leave open, in the order firms turn to
 * them, each paid its own track's wage: technical schools train for a technician's bench, and the
 * computing track comes last since offices ask it for posts of its own.
 */
export const SUBSTITUTES: Readonly<Record<string, ReadonlyArray<string>>> = {
	technician: [
		"secondary-electrical",
		"secondary-mechanical",
		"secondary-construction",
		"secondary-computing",
	],
};

/** One pass of matching workers to posts: who may take the posts asking for `required`. */
export interface FillingStep {
	required: string;
	holders: ReadonlyArray<string>;
	substitute: boolean;
}

/**
 * The passes that fill the posts, best-paid first: each post by its own holders at its wage, and
 * each substitute track at its own wage, after the posts that ask for that track at the same pay,
 * so a substitute takes only holders the posts asking for them leave free.
 */
export function fillingSteps(ordered: ReadonlyArray<string>): FillingStep[] {
	let steps: Array<FillingStep & { factor: number }> = [];
	for (let required of ordered) {
		let holders = QUALIFICATION_ORDER.filter((held) => satisfies(held, required)).sort(
			(a, b) => factorOf(a) - factorOf(b),
		);
		steps.push({ required, holders, substitute: false, factor: factorOf(required) });
		for (let held of SUBSTITUTES[required] ?? []) {
			steps.push({ required, holders: [held], substitute: true, factor: factorOf(held) });
		}
	}
	return steps
		.map((step, index) => ({ step, index }))
		.sort(
			(a, b) =>
				b.step.factor - a.step.factor ||
				Number(a.step.substitute) - Number(b.step.substitute) ||
				a.index - b.index,
		)
		.map(({ step }) => step);
}

/** The multiple a job in a building of `type` pays under `rates`. */
export function typeWage(rates: WageRates, type: string): number {
	return rates.byType.get(type) ?? 1;
}

/** `prices.wage` scaled to the basic wage this game pays, at the town's wage level. */
export function basicWage(world: World): number {
	let wage = world.data.config.prices.wage * wageLevel(world);
	return world.data.config.settings.wages === "qualified" ? wage * WAGE_SCALE : wage;
}

/** What a building costs to run each month, in currency units, with every post filled. */
export interface RunningCost {
	upkeep: number;
	/** Pay for its staff at this month's wages. */
	wages: number;
	staff: number;
}

/**
 * What a building of `type` built today costs a month: its upkeep and its staff's pay at the
 * city's current wages, every post filled; null for a type that cannot be built now. Pass one
 * `rates` when pricing many types, since computing them walks every post in the city.
 */
export function runningCost(
	world: World,
	type: string,
	rates: WageRates = wageRates(world),
): RunningCost | null {
	let building = world.content.buildings[type];
	if (building === undefined) return null;
	let figures = constructionFigures(building, world.data.config.settings, world.data.time)?.figures;
	if (figures === undefined) return null;
	let staff = figures.capabilities.jobs ?? 0;
	let wages = staff * basicWage(world) * typeWage(rates, type);
	return { upkeep: figures.monthlyUpkeep, wages, staff };
}

/** A qualification's wage multiple, 1 for an id the catalog does not know. */
function factorOf(id: string): number {
	return QUALIFICATIONS[id]?.wageFactor ?? 1;
}

/** Workers each building's posts ask a qualification of, summed over the city. */
export function postsByQualification(world: World): Map<string, number> {
	let posts = new Map<string, number>();
	for (let building of world.buildings()) {
		if (building.workers === 0) continue;
		let shares = world.content.buildings[building.type]?.posts;
		if (shares === undefined) continue;
		for (let [id, share] of Object.entries(shares)) {
			posts.set(id, (posts.get(id) ?? 0) + building.workers * share);
		}
	}
	return posts;
}

/**
 * Workers holding each qualification: residents of working age by their bands' participation,
 * scaled to the jobs filled, so a city's unemployment and the commuters who come in to work
 * spread over every qualification alike.
 */
function workerPools(world: World): Map<string, number> {
	let pools = new Map<string, number>();
	let residents = world.data.population[world.municipality];
	if (residents?.qualified === undefined) return pools;
	let working = 0;
	for (let [index, count] of residents.cohorts.entries()) {
		working += count * (AGE_BANDS[index]?.participation ?? 0);
	}
	if (working <= 0) return pools;
	let { employed, inboundCommuters } = world.data.stats;
	let scale = (employed + inboundCommuters) / working;
	for (let id of QUALIFICATION_ORDER) {
		let held = 0;
		for (let [index, count] of (residents.qualified[id] ?? []).entries()) {
			held += count * (AGE_BANDS[index]?.participation ?? 0);
		}
		pools.set(id, held * scale);
	}
	return pools;
}

/**
 * What a worker holding less than a post's `factor` earns on average: the holders still free
 * whose qualifications pay less, and the basic wage for everyone else.
 */
function belowFactor(pools: Map<string, number>, factor: number): number {
	let people = 0;
	let paid = 0;
	for (let [id, count] of pools) {
		let each = factorOf(id);
		if (each >= factor || count <= 0) continue;
		people += count;
		paid += count * each;
	}
	return people <= 0 ? 1 : Math.max(1, paid / people);
}

/** Each type's pay: basic for its posts that need nothing, each other post at its rate. */
function typeFactors(world: World, rates: Map<string, number>): Map<string, number> {
	let byType = new Map<string, number>();
	for (let [id, type] of Object.entries(world.content.buildings)) {
		if (type.posts === undefined) continue;
		let factor = 1;
		for (let [required, share] of Object.entries(type.posts)) {
			factor += share * ((rates.get(required) ?? factorOf(required)) - 1);
		}
		byType.set(id, factor);
	}
	return byType;
}

/** The multiple an average local job pays: every building's workers at its type's pay. */
function averageFactor(world: World, byType: Map<string, number>): number {
	let workers = 0;
	let paid = 0;
	for (let building of world.buildings()) {
		if (building.workers === 0) continue;
		workers += building.workers;
		paid += building.workers * (byType.get(building.type) ?? 1);
	}
	return workers <= 0 ? 1 : paid / workers;
}

/** Workers left holding a qualification some post asks for, above secondary school. */
function unusedHolders(
	pools: Map<string, number>,
	posts: Map<string, number>,
): Record<string, number> {
	let unused: Record<string, number> = {};
	let basic = factorOf("secondary");
	for (let id of posts.keys()) {
		let left = Math.round(pools.get(id) ?? 0);
		if (factorOf(id) > basic && left > 0) unused[id] = left;
	}
	return unused;
}
