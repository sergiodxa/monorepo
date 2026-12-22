/**
 * Public approval: how the city's adults judge each government, from outcomes they live with
 * against what they have come to expect. Each outcome counts for the government holding its
 * power over the city, so approval always comes with the components that moved it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Power } from "./types";
import type { World } from "./world";

import { YEAR } from "./calendar";
import { careAccess } from "./care-kinds";
import { holderOf } from "./control";
import { residentHousehold } from "./households";
import { TAX_REASONS } from "./taxes";

/** What residents judge, each measured so that more is better. */
export type ComponentId =
	| "income"
	| "employment"
	| "affordability"
	| "electricity"
	| "water"
	| "schools"
	| "clinics";

/** One judged outcome: this month's value, what residents expected, and how satisfied they are. */
export interface Component {
	outcome: number;
	expectation: number;
	/** 0 to 1; one half when the outcome meets the expectation. */
	satisfaction: number;
}

/** A government's approval among adults, 0 to 1, and the components it was computed from. */
export interface Opinion {
	approval: number;
	components: Partial<Record<ComponentId, Component>>;
	/** Approval taken off for vetoes of the chamber's bills, already subtracted from `approval`. */
	vetoPenalty?: number;
}

/** Approval a veto costs the government at once, fading evenly over `VETO_PENALTY_MINUTES`. */
export const VETO_PENALTY = 0.03;

/** How long a veto weighs on approval. */
export const VETO_PENALTY_MINUTES = YEAR;

/** What the government's vetoes still cost it now: each one's penalty, faded by its age. */
export function vetoPenalty(world: World, government: string): number {
	let total = 0;
	for (let bill of Object.values(world.data.bills)) {
		if (bill.vetoedAt === undefined || bill.command.actor !== government) continue;
		let age = world.data.time - bill.vetoedAt;
		if (age < VETO_PENALTY_MINUTES) total += VETO_PENALTY * (1 - age / VETO_PENALTY_MINUTES);
	}
	return total;
}

/** Months for residents' expectations to move halfway to a changed outcome. */
export const EXPECTATION_HALF_LIFE_MONTHS = 12;

/**
 * The gap between outcome and expectation that moves satisfaction from one half to about 0.73
 * or 0.27: income gaps are relative to what was expected, shares are absolute.
 */
export const SENSITIVITY: Readonly<Record<ComponentId, number>> = {
	income: 0.05,
	employment: 0.03,
	affordability: 0.05,
	electricity: 0.05,
	water: 0.05,
	schools: 0.05,
	clinics: 0.05,
};

/** The power whose holder answers for each component; income goes to whoever taxes it. */
export const COMPONENT_POWER: Readonly<Record<Exclude<ComponentId, "income">, Power>> = {
	employment: "urban-planning",
	affordability: "urban-planning",
	electricity: "infrastructure",
	water: "infrastructure",
	schools: "education",
	clinics: "healthcare",
};

/**
 * How much each adult age band weighs each component, youngest adult band first (15–24, 25–44,
 * 45–64, 65–79, 80+): the young weigh schools and jobs, the old weigh clinics.
 */
export const BAND_WEIGHTS: ReadonlyArray<Readonly<Record<ComponentId, number>>> = [
	{
		income: 1,
		employment: 1,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 2,
		clinics: 0.5,
	},
	{
		income: 1,
		employment: 1,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 1.5,
		clinics: 1,
	},
	{
		income: 1,
		employment: 1,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 0.5,
		clinics: 1,
	},
	{
		income: 1,
		employment: 0.3,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 0.2,
		clinics: 2,
	},
	{ income: 1, employment: 0, affordability: 1, electricity: 1, water: 1, schools: 0, clinics: 3 },
];

/** Index of the first adult age band, 15–24. */
const FIRST_ADULT_BAND = 2;

/** Share of the gap to a new outcome that expectations close each month. */
const ADAPTATION = 1 - 0.5 ** (1 / EXPECTATION_HALF_LIFE_MONTHS);

/** A share where nothing measured counts as fully met. */
function share(part: number, whole: number): number {
	return whole <= 0 ? 1 : Math.min(1, part / whole);
}

/** This month's outcome of every component the city can measure; income needs a resident. */
export function outcomes(world: World): Partial<Record<ComponentId, number>> {
	let { stats } = world.data;
	let measured: Partial<Record<ComponentId, number>> = {
		employment: share(stats.employed + stats.commuters, stats.laborForce),
		electricity: stats.electricity.satisfaction,
		water: stats.water.satisfaction,
		schools: share(stats.education.enrolled, stats.education.students),
		clinics: careAccess(stats.healthcare),
	};
	let household = residentHousehold(world);
	if (household !== null && household.wages > 0) {
		measured.income = household.wages - household.rent - household.incomeTax - household.bills;
		measured.affordability = 1 - Math.min(1, household.rent / household.wages);
	}
	return measured;
}

/** Satisfaction with an outcome against its expectation: a logistic of the scaled gap. */
export function satisfaction(id: ComponentId, outcome: number, expectation: number): number {
	let gap =
		id === "income"
			? (outcome - expectation) / Math.max(1, Math.abs(expectation))
			: outcome - expectation;
	return 1 / (1 + Math.exp(-gap / SENSITIVITY[id]));
}

/**
 * Each government's share of the city's income, by what it collected there last month in the
 * taxes residents and businesses pay; a government that collected nothing answers for none of it.
 */
function incomeShares(world: World): Map<string, number> {
	let taken = new Map<string, number>();
	let total = 0;
	for (let government of Object.values(world.data.governments)) {
		let lines = world.data.ledger.previous[government.account] ?? {};
		let amount = Object.values(TAX_REASONS).reduce(
			(sum, reason) => sum + Math.max(0, lines[reason] ?? 0),
			0,
		);
		if (amount <= 0) continue;
		taken.set(government.id, amount);
		total += amount;
	}
	for (let [id, amount] of taken) taken.set(id, amount / total);
	return taken;
}

/**
 * The components each government answers for, with the weight it carries each: the full weight
 * for a power's holder, and a government's share of the tax it took for income.
 */
function attribution(world: World, ids: ComponentId[]): Map<string, Map<ComponentId, number>> {
	let byGovernment = new Map<string, Map<ComponentId, number>>();
	let add = (government: string, id: ComponentId, weight: number) => {
		let components = byGovernment.get(government) ?? new Map<ComponentId, number>();
		components.set(id, weight);
		byGovernment.set(government, components);
	};
	for (let id of ids) {
		if (id === "income") {
			for (let [government, weight] of incomeShares(world)) add(government, id, weight);
			continue;
		}
		let holder = holderOf(world.data, world.municipality, COMPONENT_POWER[id]);
		if (holder !== null) add(holder.id, id, 1);
	}
	return byGovernment;
}

/**
 * Approval among adults: each adult band's weighted satisfaction with the components the
 * government answers for, averaged over the bands by their adults. Null without adults.
 */
function approvalOf(
	cohorts: ReadonlyArray<number>,
	components: Map<ComponentId, number>,
	judged: Partial<Record<ComponentId, Component>>,
): number | null {
	let adults = 0;
	let total = 0;
	for (let [offset, weights] of BAND_WEIGHTS.entries()) {
		let count = cohorts[FIRST_ADULT_BAND + offset] ?? 0;
		let weighted = 0;
		let weightSum = 0;
		for (let [id, share] of components) {
			let component = judged[id];
			if (component === undefined) continue;
			let weight = weights[id] * share;
			weighted += weight * component.satisfaction;
			weightSum += weight;
		}
		if (count === 0 || weightSum === 0) continue;
		adults += count;
		total += count * (weighted / weightSum);
	}
	return adults === 0 ? null : total / adults;
}

/**
 * Judges this month's outcomes against expectations, records every government's approval, then
 * moves expectations toward the outcomes. A component judged for the first time meets its
 * expectation, so a new city starts from one half.
 */
export function updateOpinion(world: World): void {
	let measured = outcomes(world);
	let ids = (Object.keys(measured) as ComponentId[]).sort();
	let { expectations } = world.data.opinion;
	let judged: Partial<Record<ComponentId, Component>> = {};
	for (let id of ids) {
		let outcome = measured[id] ?? 0;
		let expectation = expectations[id] ?? outcome;
		judged[id] = { outcome, expectation, satisfaction: satisfaction(id, outcome, expectation) };
		expectations[id] = expectation + ADAPTATION * (outcome - expectation);
	}
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	for (let [government, components] of [...attribution(world, ids)].sort(([a], [b]) =>
		a.localeCompare(b),
	)) {
		let approval = approvalOf(cohorts, components, judged);
		if (approval === null) continue;
		let penalty = vetoPenalty(world, government);
		let opinion: Opinion = {
			approval: Math.max(0, approval - penalty),
			components: Object.fromEntries([...components.keys()].map((id) => [id, judged[id]])),
		};
		if (penalty > 0) opinion.vetoPenalty = penalty;
		world.data.opinion.governments[government] = opinion;
		world.changes.push({ type: "opinion", government, opinion: structuredClone(opinion) });
	}
}
