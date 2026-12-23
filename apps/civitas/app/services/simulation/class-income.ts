/**
 * Income by social class: what a household takes home from the city's jobs, pensions and the
 * businesses it owns, measured against the basket its own size and ages need, and the class each
 * income places it in. Arrivals take the class the posts they come for pay.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { MIGRANT_PROFILE, participation, totalPopulation } from "./demography";
import { connectionsOf } from "./growth";
import { effectiveJobs } from "./indicators";
import { toUnits } from "./money";
import { pension, retirees } from "./pensions";
import { BUENOS_AIRES_MIX, CLASS_INCOME, noClasses, SOCIAL_CLASSES } from "./social-classes";
import { regionalLevel, workdaysLost } from "./wage-level";
import { basicWage, typeWage, wageRates } from "./wages";

/**
 * Adult equivalents of a member of each age band, from INDEC's table: the basic basket of a
 * household counts each member by what a person of that age eats and spends.
 */
export const ADULT_EQUIVALENTS: ReadonlyArray<number> = [0.45, 0.7, 0.88, 0.88, 0.88, 0.7, 0.65];

/** Adult equivalents of the household of four whose basket one wage buys. */
export const REFERENCE_EQUIVALENTS = 3.09;

/**
 * The lowest monthly household income, in the household's own baskets, of the classes income
 * decides, poorest first: extreme lower below the indigence line, then lower, working, lower
 * middle, middle and upper middle. The new rich and the traditional class live on what they own.
 */
export const CLASS_FLOORS: ReadonlyArray<number> = [0, 0.54, 1, 1.59, 2.5, 5.09];

/** The share of the city's dividends each class owns, by weight: almost all go to the top. */
export const OWNERSHIP_WEIGHT: ReadonlyArray<number> = [0, 0, 0, 0.02, 0.1, 0.5, 4, 4];

/**
 * How pay spreads around what a job pays on average: the City's unregistered employees, about
 * 27% of them, earn about half, and as many earn half again above it, so the average holds.
 */
export const PAY_SPREAD: ReadonlyArray<{ factor: number; share: number }> = [
	{ factor: 0.5, share: 0.27 },
	{ factor: 1, share: 0.46 },
	{ factor: 1.5, share: 0.27 },
];

/** One kind of earner: what the job pays as a share of `prices.wage`, and its share of earners. */
export interface Earning {
	wages: number;
	share: number;
}

/** A class split of households with each class's average income in its own baskets. */
export interface ClassIncome {
	/** Each class's share of the households. */
	shares: number[];
	/** Each class's average household income in its own baskets; 0 for an empty class. */
	baskets: number[];
}

/** What a household of `profile`'s ages and `size` members needs, as baskets of the household of four. */
export function householdBasket(size: number, profile: ReadonlyArray<number>): number {
	let weight = 0;
	let members = 0;
	for (let [index, share] of profile.entries()) {
		weight += share * (ADULT_EQUIVALENTS[index] ?? 0.88);
		members += share;
	}
	if (members <= 0) return 0;
	return (size * weight) / members / REFERENCE_EQUIVALENTS;
}

/** The class a household earning `baskets` of its own basket a month belongs to. */
export function classOfIncome(baskets: number): number {
	let index = 0;
	for (let [candidate, floor] of CLASS_FLOORS.entries()) if (baskets >= floor) index = candidate;
	return index;
}

/**
 * Households split by class when each has `workers` earners on average, as households of none,
 * one or two earners in the proportions that average gives, each earner paid as `pay` draws,
 * plus `other` income from pensions and ownership, all against a basket of `basket` wages.
 */
export function incomeClasses(
	pay: ReadonlyArray<Earning>,
	workers: number,
	other: number,
	basket: number,
): ClassIncome {
	let perHome = Math.max(0, Math.min(2, workers));
	let two = Math.max(0, perHome - 1);
	let one = perHome > 1 ? 1 - two : perHome;
	let none = 1 - one - two;
	let shares = noClasses();
	let income = noClasses();
	let add = (share: number, wages: number) => {
		if (share <= 0) return;
		let baskets = basket <= 0 ? 0 : wages / basket;
		let index = classOfIncome(baskets);
		shares[index] = (shares[index] ?? 0) + share;
		income[index] = (income[index] ?? 0) + share * baskets;
	};
	add(none, other);
	let spread = spreadPay(pay);
	for (let first of spread) {
		add(one * first.share, first.wages + other);
		for (let second of spread) {
			add(two * first.share * second.share, first.wages + second.wages + other);
		}
	}
	let baskets = shares.map((share, index) => (share > 0 ? (income[index] ?? 0) / share : 0));
	return { shares, baskets };
}

/**
 * `pay` spread by `PAY_SPREAD`, with earners of the same pay to the hundredth of a wage merged,
 * so a city of many building types still weighs few pairs of earners.
 */
function spreadPay(pay: ReadonlyArray<Earning>): Earning[] {
	let merged = new Map<number, number>();
	for (let earning of pay) {
		for (let { factor, share } of PAY_SPREAD) {
			let wages = Math.round(earning.wages * factor * 100) / 100;
			merged.set(wages, (merged.get(wages) ?? 0) + earning.share * share);
		}
	}
	return [...merged].map(([wages, share]) => ({ wages, share }));
}

/**
 * What the posts a newcomer can take pay, as shares of `prices.wage`: the city's jobs nobody
 * living in it fills, at what their building type pays, and the region's open jobs at its wage.
 * Empty when no post is open.
 */
export function openPostPay(world: World): Earning[] {
	let { stats } = world.data;
	let rates = wageRates(world);
	let basic = (basicWage(world) * (1 - workdaysLost(world))) / world.data.config.prices.wage;
	let local = Math.max(0, stats.jobs - stats.employed);
	let regional = Math.max(0, connectionsOf(world).regionalJobs - stats.commuters);
	let byType = new Map<string, number>();
	let jobs = 0;
	for (let building of world.buildings()) {
		let count = effectiveJobs(building, world.content);
		if (count <= 0) continue;
		byType.set(building.type, (byType.get(building.type) ?? 0) + count);
		jobs += count;
	}
	let open = jobs <= 0 ? regional : local + regional;
	if (open <= 0) return [];
	let pay: Earning[] = [];
	if (jobs > 0) {
		for (let [type, count] of byType) {
			let share = (local * count) / jobs / open;
			pay.push({ wages: typeWage(rates, type) * basic, share });
		}
	}
	if (regional > 0) pay.push({ wages: regionalLevel(world), share: regional / open });
	return pay;
}

/**
 * The class mix of the households moving in this week: the migrants' ages and earners, paid as
 * the posts open to them pay, against the basket of a household of `size`. Null with no post open.
 */
export function arrivalClasses(world: World, size: number): number[] | null {
	let pay = openPostPay(world);
	if (pay.length === 0 || size <= 0) return null;
	let workers = size * participation(MIGRANT_PROFILE);
	let basket = householdBasket(size, MIGRANT_PROFILE);
	return incomeClasses(pay, workers, 0, basket).shares;
}

/**
 * What the city's residents take home, as the class split and baskets of its households: earners
 * at what their jobs pay, the pensions of its retirees, and this month's dividends attributed to
 * the classes that own businesses. Null before anyone lives in the city.
 */
export function residentIncome(world: World, size: number): ClassIncome | null {
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	let people = totalPopulation(cohorts);
	if (people <= 0 || size <= 0) return null;
	let homes = people / size;
	let { employed, commuters } = world.data.stats;
	let { wage } = world.data.config.prices;
	let pay = residentPay(world);
	let pensions = (retirees(world) * pension(world)) / wage / homes;
	let profile = cohorts.map((count) => count / people);
	let basket = householdBasket(size, profile);
	let base = incomeClasses(pay, (employed + commuters) / homes, pensions, basket);
	let owned = ownershipIncome(world) / wage;
	if (owned <= 0) return base;
	let classes = world.data.population[world.municipality]?.classes ?? noClasses();
	let weights = classes.map((count, index) => count * (OWNERSHIP_WEIGHT[index] ?? 0));
	let total = weights.reduce((sum, weight) => sum + weight, 0);
	let baskets = [...base.baskets];
	for (let [index, weight] of weights.entries()) {
		let households = (classes[index] ?? 0) / size;
		if (total <= 0 || households <= 0) continue;
		baskets[index] = (baskets[index] ?? 0) + (owned * weight) / total / households / basket;
	}
	return { shares: base.shares, baskets };
}

/** What the city's working residents earn: local jobs at their type's pay, commuters at the region's. */
function residentPay(world: World): Earning[] {
	let { employed, commuters, inboundCommuters } = world.data.stats;
	let earners = employed + commuters;
	if (earners <= 0) return [];
	let rates = wageRates(world);
	let basic = (basicWage(world) * (1 - workdaysLost(world))) / world.data.config.prices.wage;
	let byType = new Map<string, number>();
	let workers = 0;
	for (let building of world.buildings()) {
		if (building.workers <= 0) continue;
		byType.set(building.type, (byType.get(building.type) ?? 0) + building.workers);
		workers += building.workers;
	}
	let pay: Earning[] = [];
	let local = workers <= 0 ? 0 : Math.min(employed, workers - inboundCommuters);
	for (let [type, count] of byType) {
		pay.push({ wages: typeWage(rates, type) * basic, share: (local * count) / workers / earners });
	}
	let regional = earners - local;
	if (regional > 0) pay.push({ wages: regionalLevel(world), share: regional / earners });
	return pay;
}

/** Last month's dividends households received, in currency. */
function ownershipIncome(world: World): number {
	let books = world.data.ledger.previous[world.data.city.households] ?? {};
	return toUnits(Math.max(0, books.dividends ?? 0));
}

/** The share of households in the lower middle, middle and upper middle classes. */
export function middleShare(shares: ReadonlyArray<number>): number {
	let total = shares.reduce((sum, share) => sum + share, 0);
	if (total <= 0) return 0;
	let middle = ["lower-middle", "middle", "upper-middle"] as const;
	let sum = 0;
	for (let name of middle) sum += shares[SOCIAL_CLASSES.indexOf(name)] ?? 0;
	return sum / total;
}

/**
 * How readily each class leaves a city short of services, against the lower middle class: the
 * better-off can afford a move and have a job to go to, the poor stay and do without.
 */
export const SERVICE_LEAVERS = [0.25, 0.4, 0.7, 1, 1.6, 2.5, 3, 3];

/**
 * The classes of the families leaving a city short of services: the city's own classes, the
 * better-off overrepresented by how readily each leaves.
 */
export function serviceLeavers(classes: ReadonlyArray<number>): number[] {
	return classes.map((count, index) => count * (SERVICE_LEAVERS[index] ?? 1));
}

/**
 * Share of each class's arrivals, poorest first, that a city buried in uncollected waste turns
 * away when classes tolerate it differently: the poor still come for work, the better-off stay away.
 */
export const WASTE_REPEL_BY_CLASS: ReadonlyArray<number> = [0, 0, 0.3, 0.95, 1, 1, 1, 1];

/**
 * Share of each class's households a week, poorest first and before the game's departure share,
 * that leave a city buried in uncollected waste: the better-off leave fastest, the poor stay.
 */
export const WASTE_DEPARTURE_BY_CLASS: ReadonlyArray<number> = [
	0, 0, 0.005, 0.035, 0.05, 0.06, 0.07, 0.07,
];

/** The arriving class mix with each class kept as far as `dirt`, from 0 to 1, lets it come. */
export function wasteArrivals(mix: ReadonlyArray<number>, dirt: number): number[] {
	return mix.map((share, index) => share * (1 - dirt * (WASTE_REPEL_BY_CLASS[index] ?? 1)));
}

/**
 * Residents of each class leaving this week over uncollected waste, before the game's departure
 * share: none in a clean city, and mostly the better-off in a dirty one.
 */
export function wasteLeavers(classes: ReadonlyArray<number>, dirt: number): number[] {
	return classes.map((count, index) => count * dirt * (WASTE_DEPARTURE_BY_CLASS[index] ?? 0));
}

/** The mean household income of the City of Buenos Aires' mix of classes, in basic baskets. */
const MIX_INCOME = BUENOS_AIRES_MIX.reduce(
	(sum, share, index) => sum + share * (CLASS_INCOME[index] ?? 0),
	0,
);

/**
 * How much a minute is worth to a household of the class at `index`, against the City of Buenos
 * Aires' mix: in proportion to its income, so a fare weighs as more minutes for a poorer rider
 * and a city in the City's mix values a minute at the average.
 */
export function valueOfTimeFactor(index: number): number {
	return (CLASS_INCOME[index] ?? 0) / MIX_INCOME;
}
