/**
 * Aggregate cities: the territories around the playable city, simulated as cohorts, dwellings,
 * jobs and land with no tiles. Each month they age, earn, pay and build, and the government that
 * governs them funds their public services, so the province has an economy of its own to run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { Government, WorldState } from "./types";
import type { World } from "./world";

import {
	EMIGRANT_PROFILE,
	laborForce,
	monthOfLife,
	removeByProfile,
	splitByProfile,
	totalPopulation,
} from "./demography";
import { householdSpending } from "./households";
import { toCentavos } from "./money";
import { collectTax } from "./taxes";

/** A city simulated in aggregate: its residents, what it has built and the land it has left. */
export interface AggregateCity {
	territory: string;
	/** Its households' and businesses' accounts, like the playable city's. */
	accounts: { households: string; businesses: string };
	cohorts: number[];
	capacity: { dwellings: number; jobs: number };
	/** Hectares still available for development within its limits. */
	developableLand: number;
	/** Map marker, in kilometres east and south of the playable city's centre. */
	position: { x: number; y: number };
}

/** An aggregate city as a scenario founds it, sized from its population. */
export interface ScenarioAggregate {
	territory: string;
	population: number;
	developableLand: number;
	position: { x: number; y: number };
}

/** Residents per dwelling, the national average household. */
export const PERSONS_PER_DWELLING = 3;

/** Dwellings kept vacant for people moving, as a share of those occupied. */
export const VACANCY = 0.03;

/** Share of the labour force without a job when every vacancy is filled. */
export const FRICTIONAL_UNEMPLOYMENT = 0.07;

/** Hectares of land, streets included, one dwelling takes: about 33 dwellings a hectare. */
export const HECTARES_PER_DWELLING = 0.03;

/** Hectares of land one job's premises take. */
export const HECTARES_PER_JOB = 0.01;

/** What businesses invest, in currency units, to build one dwelling. */
export const DWELLING_COST = 60_000;

/** What businesses invest, in currency units, to build the premises for one job. */
export const JOB_COST = 30_000;

/** The most capacity grows in a month, as a share of what stands, so building takes years. */
export const MONTHLY_GROWTH_LIMIT = 0.005;

/** Monthly rent of one dwelling, in currency units. */
export const DWELLING_RENT = 540;

/** What a job sells outside the city each month, as a multiple of its wage. */
export const EXPORTS_PER_WAGE = 0.5;

/** Share of what residents spend locally that businesses pay out again for imported goods. */
export const IMPORT_SHARE = 0.6;

/** Monthly cost of public services per resident, paid by the government that runs them. */
export const SERVICE_COST_PER_RESIDENT = 40;

/** Months of their aggregate cities' public services a governing government holds at founding. */
export const FOUNDING_RESERVE_MONTHS = 12;

/** The age mix of an established Argentine city, youngest band first. */
export const ESTABLISHED_PROFILE: ReadonlyArray<number> = [0.07, 0.15, 0.16, 0.27, 0.21, 0.1, 0.04];

/** Dwellings that house `population` with the vacancy kept for people moving. */
function dwellingsFor(population: number): number {
	return Math.ceil((population / PERSONS_PER_DWELLING) * (1 + VACANCY));
}

/** Jobs that employ `cohorts`' labour force down to frictional unemployment. */
function jobsFor(cohorts: ReadonlyArray<number>): number {
	return Math.round(laborForce(cohorts) * (1 - FRICTIONAL_UNEMPLOYMENT));
}

/** An aggregate city at founding: as many dwellings and jobs as its residents need. */
export function foundAggregate(seed: ScenarioAggregate): AggregateCity {
	let cohorts = splitByProfile(seed.population, ESTABLISHED_PROFILE);
	return {
		territory: seed.territory,
		accounts: {
			households: `a-${seed.territory}-households`,
			businesses: `a-${seed.territory}-businesses`,
		},
		cohorts,
		capacity: { dwellings: dwellingsFor(seed.population), jobs: jobsFor(cohorts) },
		developableLand: seed.developableLand,
		position: seed.position,
	};
}

/**
 * The government that runs a territory's public services: the innermost one, over the territory
 * or an enclosing one, that holds the public-spending power.
 */
export function governingGovernment(
	state: Pick<WorldState, "governments" | "territories">,
	territory: string,
): Government | null {
	for (let current: string | null = territory; current !== null;) {
		for (let government of Object.values(state.governments)) {
			if (government.jurisdiction === current && government.powers.includes("public-spending"))
				return government;
		}
		current = state.territories[current]?.parent ?? null;
	}
	return null;
}

/**
 * What each governing government's account holds at founding, in centavos, keyed by account: a
 * year of the public services it pays for in its aggregate cities, so a budget out of balance
 * shows as a deficit before the reserves run out.
 */
export function foundingReserves(
	state: Pick<WorldState, "governments" | "territories">,
	aggregates: ReadonlyArray<AggregateCity>,
): Record<string, number> {
	let reserves: Record<string, number> = {};
	for (let city of aggregates) {
		let government = governingGovernment(state, city.territory);
		if (government === null) continue;
		let monthly = toCentavos(totalPopulation(city.cohorts) * SERVICE_COST_PER_RESIDENT);
		reserves[government.account] =
			(reserves[government.account] ?? 0) + FOUNDING_RESERVE_MONTHS * monthly;
	}
	return reserves;
}

/** Applies a month of births, deaths and ageing, then sends away whoever no dwelling houses. */
function liveMonth(city: AggregateCity, random: Random): void {
	let { deaths, ageing, births } = monthOfLife(city.cohorts, random);
	for (let [index, died] of deaths.entries())
		city.cohorts[index] = (city.cohorts[index] ?? 0) - died;
	for (let index = city.cohorts.length - 2; index >= 0; index--) {
		let moved = ageing[index] ?? 0;
		city.cohorts[index] = (city.cohorts[index] ?? 0) - moved;
		city.cohorts[index + 1] = (city.cohorts[index + 1] ?? 0) + moved;
	}
	city.cohorts[0] = (city.cohorts[0] ?? 0) + births;
	let excess = totalPopulation(city.cohorts) - city.capacity.dwellings * PERSONS_PER_DWELLING;
	if (excess > 0) removeByProfile(city.cohorts, excess, EMIGRANT_PROFILE);
}

/**
 * Settles the city's month in the order money reaches each party: businesses pay wages and sell
 * outside, households pay rent, income tax and spend, businesses pay for imports and business
 * tax, and the governing government pays for its public services there.
 */
function settleMonth(world: World, city: AggregateCity): void {
	let { households, businesses } = city.accounts;
	let { external } = world.data.city;
	let wage = world.data.config.prices.wage;
	let employed = Math.min(laborForce(city.cohorts), city.capacity.jobs);
	let population = totalPopulation(city.cohorts);
	let occupied = Math.min(city.capacity.dwellings, Math.ceil(population / PERSONS_PER_DWELLING));

	let exports = world.transfer(
		external,
		businesses,
		toCentavos(employed * wage * EXPORTS_PER_WAGE),
		"exports",
	);
	let wages = world.transfer(businesses, households, toCentavos(employed * wage), "wages");
	let rent = world.transfer(households, businesses, toCentavos(occupied * DWELLING_RENT), "rent");
	let incomeTax = collectTax(world, households, wages, "income", city.territory);
	let spending = Math.round(householdSpending(wages - rent - incomeTax, world.balance(households)));
	let consumption = world.transfer(households, businesses, spending, "consumption");
	world.transfer(businesses, external, Math.round(consumption * IMPORT_SHARE), "imports");
	collectTax(world, businesses, exports + rent + consumption, "business", city.territory);

	let government = governingGovernment(world.data, city.territory);
	if (government !== null) {
		let cost = toCentavos(population * SERVICE_COST_PER_RESIDENT);
		world.transfer(government.account, households, cost, "public-services");
	}
}

/**
 * Builds toward what the residents need, dwellings first: each step is capped by the monthly
 * growth limit, the land left and what businesses can pay, and the payment leaves the city.
 */
function develop(world: World, city: AggregateCity): void {
	let { businesses } = city.accounts;
	let { external } = world.data.city;
	let needs = [
		{
			kind: "dwellings" as const,
			missing: dwellingsFor(totalPopulation(city.cohorts)) - city.capacity.dwellings,
			hectares: HECTARES_PER_DWELLING,
			cost: DWELLING_COST,
		},
		{
			kind: "jobs" as const,
			missing: jobsFor(city.cohorts) - city.capacity.jobs,
			hectares: HECTARES_PER_JOB,
			cost: JOB_COST,
		},
	];
	for (let need of needs) {
		let built = Math.min(
			need.missing,
			Math.max(1, Math.floor(city.capacity[need.kind] * MONTHLY_GROWTH_LIMIT)),
			Math.floor(city.developableLand / need.hectares),
			Math.floor(world.balance(businesses) / toCentavos(need.cost)),
		);
		if (built <= 0) continue;
		world.transfer(businesses, external, toCentavos(built * need.cost), "development");
		city.capacity[need.kind] += built;
		city.developableLand = Math.max(0, city.developableLand - built * need.hectares);
	}
}

/** Runs one month of every aggregate city, in territory order, and sends each to the page. */
export function runAggregates(world: World): void {
	let random = world.random("region");
	let territories = Object.keys(world.data.aggregates).sort();
	for (let territory of territories) {
		let city = world.data.aggregates[territory];
		if (city === undefined) continue;
		liveMonth(city, random);
		settleMonth(world, city);
		develop(world, city);
		world.changes.push({ type: "aggregate", aggregate: structuredClone(city) });
	}
}
