/**
 * Public approval: how the city's adults judge each government, from outcomes they live with
 * against what they have come to expect. Each outcome counts for the government holding its
 * power over the city, so approval always comes with the components that moved it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RoadSegment } from "./road-graph";
import type { Power } from "./types";
import type { World } from "./world";

import { YEAR } from "./calendar";
import { careAccess } from "./care-kinds";
import { commuteMinutes } from "./commute";
import { holderOf } from "./control";
import { residentHousehold } from "./households";
import { litterShare } from "./litter";
import { BROKEN_CONDITION, POTHOLE_CONDITION } from "./reliability";
import { monthlyVehicleKm, pavementCondition } from "./road-wear";
import { TAX_REASONS } from "./taxes";
import { dirtShare, wasteCollected } from "./waste";

/** What residents judge, each measured so that more is better. */
export type ComponentId =
	| "income"
	| "employment"
	| "affordability"
	| "electricity"
	| "water"
	| "schools"
	| "clinics"
	| "streets"
	| "waste"
	| "commute"
	| "litter";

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
	/** Approval the river adds or takes, already counted in `approval`; absent while it is nil. */
	river?: number;
}

/**
 * Approval the river moves for the government that runs the city's sewers, at its most: a city
 * living wholly on the bank of a foul river gives this much less, one by a good river half of it
 * more, in proportion to how many residents live by it and how close.
 */
export const RIVER_APPROVAL = 0.04;

/** The approval the river adds to or takes from `government`'s, from last month's mood by it. */
export function riverApproval(world: World, government: string): number {
	let mood = world.data.stats.sanitation?.riverMood ?? 0;
	if (mood === 0) return 0;
	let holder = holderOf(world.data, world.municipality, "infrastructure");
	if (holder?.id !== government) return 0;
	return RIVER_APPROVAL * mood;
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
 * or 0.27: income gaps are relative to what was expected, shares are absolute; the streets
 * follow `streetsSatisfaction` instead.
 */
export const SENSITIVITY: Readonly<Record<ComponentId, number>> = {
	income: 0.05,
	employment: 0.03,
	affordability: 0.05,
	electricity: 0.05,
	water: 0.05,
	schools: 0.05,
	clinics: 0.05,
	streets: 0.05,
	waste: 0.05,
	commute: 0.05,
	litter: 0.05,
};

/**
 * The power whose holder answers for each component; income goes to whoever taxes it, and the
 * streets to whoever owns them.
 */
export const COMPONENT_POWER: Readonly<
	Record<Exclude<ComponentId, "income" | "streets" | "waste" | "commute" | "litter">, Power>
> = {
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
		streets: 1,
		waste: 1,
		commute: 1,
		litter: 1,
	},
	{
		income: 1,
		employment: 1,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 1.5,
		clinics: 1,
		streets: 1,
		waste: 1,
		commute: 1,
		litter: 1,
	},
	{
		income: 1,
		employment: 1,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 0.5,
		clinics: 1,
		streets: 1,
		waste: 1,
		commute: 1,
		litter: 1,
	},
	{
		income: 1,
		employment: 0.3,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 0.2,
		clinics: 2,
		streets: 0.7,
		waste: 1,
		commute: 0.3,
		litter: 1,
	},
	{
		income: 1,
		employment: 0,
		affordability: 1,
		electricity: 1,
		water: 1,
		schools: 0,
		clinics: 3,
		streets: 0.4,
		waste: 1,
		commute: 0.1,
		litter: 1,
	},
];

/** The town size up to which the streets take `STREETS_SMALL_SHARE` of approval. */
export const STREETS_SMALL_TOWN = 2_000;

/** The share of approval a town of `STREETS_SMALL_TOWN` gives its streets: about 8 points when all are broken. */
export const STREETS_SMALL_SHARE = 0.16;

/** How much the streets' share grows for each tenfold growth in residents. */
export const STREETS_SHARE_PER_DECADE = 0.14;

/** The streets' share of approval in a large city: about 18 points when all are broken. */
export const STREETS_MAX_SHARE = 0.4;

/** How bad a street counts the moment it has potholes; it grows to `HEAVY_POTHOLED_BADNESS` as they deepen. */
export const LIGHT_POTHOLED_BADNESS = 0.2;

/** How bad a street counts with potholes about to break it up; a broken or closed one counts 1. */
export const HEAVY_POTHOLED_BADNESS = 0.8;

/** Months for what residents have lived with to move halfway to the streets as they are now. */
export const STREETS_MEMORY_MONTHS = 3;

/** Share of the gap to the streets as they are now that residents' memory closes each month. */
const STREETS_MEMORY = 1 - 0.5 ** (1 / STREETS_MEMORY_MONTHS);

/**
 * How dissatisfied residents are, from none to the most, at each share of driving gone bad:
 * nothing within the first 5%, little while a few streets are bad, a third with every street
 * lightly potholed, most once potholes run deep, and all with every street broken.
 */
export const STREETS_SEVERITY: ReadonlyArray<readonly [number, number]> = [
	[0.05, 0],
	[0.12, 0.04],
	[0.25, 0.3],
	[0.55, 0.85],
	[1, 1],
];

/** Satisfaction with streets that fall `expectation - outcome` short: one half down to none. */
export function streetsSatisfaction(outcome: number, expectation: number): number {
	let bad = Math.max(0, expectation - outcome);
	let severity = 0;
	let previous: readonly [number, number] = [0, 0];
	for (let point of STREETS_SEVERITY) {
		if (bad <= point[0]) {
			let span = point[0] - previous[0];
			severity =
				span <= 0
					? point[1]
					: previous[1] + ((bad - previous[0]) / span) * (point[1] - previous[1]);
			return 0.5 * (1 - severity);
		}
		previous = point;
	}
	return 0;
}

/** Index of the first adult age band, 15–24. */
const FIRST_ADULT_BAND = 2;

/** Share of the gap to a new outcome that expectations close each month. */
const ADAPTATION = 1 - 0.5 ** (1 / EXPECTATION_HALF_LIFE_MONTHS);

/** A share where nothing measured counts as fully met. */
function share(part: number, whole: number): number {
	return whole <= 0 ? 1 : Math.min(1, part / whole);
}

/** Last month's driving on one government's streets, and the part of it potholes and closures took. */
interface Driving {
	driven: number;
	lost: number;
}

/**
 * Last month's driving on each road owner's streets: each segment's vehicle-km, and the part of
 * it that was bad, weighted by how bad each segment is.
 */
function drivingByOwner(world: World): Map<string, Driving> {
	let byOwner = new Map<string, Driving>();
	for (let segment of Object.values(world.data.roads.segments)) {
		let km = monthlyVehicleKm(world, segment);
		if (km <= 0) continue;
		let driving = byOwner.get(segment.owner) ?? { driven: 0, lost: 0 };
		driving.driven += km;
		driving.lost += km * badness(world, segment);
		byOwner.set(segment.owner, driving);
	}
	return byOwner;
}

/**
 * How bad driving one segment is: 0 smooth, from light to heavy as its potholes deepen towards
 * breaking it up, and 1 broken or closed.
 */
function badness(world: World, segment: RoadSegment): number {
	if (segment.outage !== undefined && segment.outage.until > world.data.time) return 1;
	let condition = pavementCondition(world, segment);
	if (condition >= POTHOLE_CONDITION) return 0;
	if (condition < BROKEN_CONDITION) return 1;
	let depth = (POTHOLE_CONDITION - condition) / (POTHOLE_CONDITION - BROKEN_CONDITION);
	return LIGHT_POTHOLED_BADNESS + depth * (HEAVY_POTHOLED_BADNESS - LIGHT_POTHOLED_BADNESS);
}

/**
 * The share of last month's driving on `owner`'s streets in good repair, or on every street
 * without one; null with no traffic there.
 */
export function streetsOutcome(world: World, owner?: string): number | null {
	let driven = 0;
	let lost = 0;
	for (let [id, driving] of drivingByOwner(world)) {
		if (owner !== undefined && id !== owner) continue;
		driven += driving.driven;
		lost += driving.lost;
	}
	return driven > 0 ? 1 - lost / driven : null;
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
		measured.income =
			household.wages -
			household.rent -
			household.incomeTax -
			household.propertyTax -
			household.bills;
		measured.affordability = 1 - Math.min(1, household.rent / household.wages);
	}
	return measured;
}

/** Satisfaction with an outcome against its expectation: a logistic of the scaled gap. */
export function satisfaction(id: ComponentId, outcome: number, expectation: number): number {
	if (id === "streets" || id === "waste" || id === "litter") {
		return streetsSatisfaction(outcome, expectation);
	}
	if (id === "commute") return commuteSatisfaction(outcome, expectation);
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
 * The share of an adult's approval the streets take at the city's size, for the government that
 * owns all of them: 0.16 in any town up to 2,000, growing with the log of residents to the cap
 * at about 100,000, and nothing in an empty town.
 */
export function streetsShare(residents: number): number {
	if (residents <= 0) return 0;
	if (residents < STREETS_SMALL_TOWN) return STREETS_SMALL_SHARE;
	let decades = Math.log10(residents / STREETS_SMALL_TOWN);
	return Math.min(STREETS_MAX_SHARE, STREETS_SMALL_SHARE + STREETS_SHARE_PER_DECADE * decades);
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
		if (id === "streets" || id === "waste" || id === "commute" || id === "litter") continue;
		let holder = holderOf(world.data, world.municipality, COMPONENT_POWER[id]);
		if (holder !== null) add(holder.id, id, 1);
	}
	return byGovernment;
}

/**
 * Each road owner's streets as residents have lived with them lately, judged against streets in
 * good repair, which residents always expect: a lasting fault keeps weighing on the owner, and
 * repairs win approval back over a few months, each owner taking the share the city's size gives.
 */
function judgeStreets(world: World): Map<string, { component: Component; share: number }> {
	let judged = new Map<string, { component: Component; share: number }>();
	if (world.data.config.settings.streetsOpinion !== "judged") return judged;
	let byOwner = drivingByOwner(world);
	let lived = (world.data.opinion.streets ??= {});
	let size = streetsShare(world.data.stats.population);
	for (let [owner, driving] of [...byOwner].sort(([a], [b]) => a.localeCompare(b))) {
		let outcome = 1 - driving.lost / driving.driven;
		let before = lived[owner] ?? 1;
		let now = before + STREETS_MEMORY * (outcome - before);
		lived[owner] = now;
		judged.set(owner, {
			component: { outcome: now, expectation: 1, satisfaction: satisfaction("streets", now, 1) },
			share: size,
		});
	}
	return judged;
}

/** Components judged against perfect service, each taking its own share of approval. */
const JUDGED_AGAINST_PERFECT: ReadonlyArray<ComponentId> = [
	"streets",
	"waste",
	"commute",
	"litter",
];

/** Share of the streets' share of approval a city's waste collection takes. */
export const WASTE_SHARE_OF_STREETS = 0.6;

/**
 * Share of approval waste collection takes on top, in proportion to the square of how dirty the
 * city has lived lately: a day's delay barely registers, while a city buried in its rubbish makes
 * collection what residents judge their government by.
 */
export const WASTE_CRISIS_SHARE = 0.25;

/**
 * Satisfaction residents add to clean collection when all of the city's waste is sorted for
 * recycling, in proportion to the share that is: a city that recycles pleases them a little.
 */
export const RECYCLING_PRAISE = 0.15;

/** Months for what residents have lived with to move halfway to the city's dirt as it is now. */
export const WASTE_MEMORY_MONTHS = 3;

/** Share of the gap to the city's dirt as it is now that residents' memory closes each month. */
const WASTE_MEMORY = 1 - 0.5 ** (1 / WASTE_MEMORY_MONTHS);

/**
 * The city's waste collection as residents have lived with it lately, judged against regular
 * collection, which they always expect, for the government holding urban services; none in a
 * game without waste or a city nobody lives in.
 */
function judgeWaste(
	world: World,
): { government: string; component: Component; share: number } | null {
	if (!wasteCollected(world) || world.data.waste === undefined) return null;
	let holder = holderOf(world.data, world.municipality, "urban-services");
	let usual = WASTE_SHARE_OF_STREETS * streetsShare(world.data.stats.population);
	if (holder === null || usual <= 0) return null;
	let outcome = 1 - dirtShare(world);
	let before = world.data.opinion.waste ?? 1;
	let now = before + WASTE_MEMORY * (outcome - before);
	let share = usual + WASTE_CRISIS_SHARE * (1 - now) ** 2;
	world.data.opinion.waste = now;
	let sorted = world.data.waste.sorted ?? 0;
	let pleased = Math.min(1, satisfaction("waste", now, 1) + RECYCLING_PRAISE * sorted);
	let component = { outcome: now, expectation: 1, satisfaction: pleased };
	return { government: holder.id, component, share };
}

/** Share of the streets' share of approval street litter takes: a third of waste's. */
export const LITTER_SHARE_OF_STREETS = 0.2;

/**
 * Street litter as residents live with it, judged against clean streets for the government
 * holding urban services: only the litter above any uncollected waste counts, so a street both
 * littered and buried is judged once, as waste; none in a game without litter.
 */
function judgeLitter(
	world: World,
): { government: string; component: Component; share: number } | null {
	let litter = world.data.litter;
	if (litter === undefined) return null;
	let holder = holderOf(world.data, world.municipality, "urban-services");
	let share = LITTER_SHARE_OF_STREETS * streetsShare(world.data.stats.population);
	if (holder === null || share <= 0) return null;
	let buried = wasteCollected(world) ? (world.data.waste?.dirt ?? {}) : {};
	let above: Record<string, number> = {};
	for (let [district, dirt] of Object.entries(litter.dirt)) {
		above[district] = Math.max(0, dirt - (buried[district] ?? 0));
	}
	let outcome = 1 - litterShare(world, above);
	let component = { outcome, expectation: 1, satisfaction: satisfaction("litter", outcome, 1) };
	return { government: holder.id, component, share };
}

/**
 * The commute residents expect one way, door to door, by the city's size: 8 minutes in a town,
 * 10 at 100,000 and 25 at ten million, growing with the log of residents in between.
 */
export const COMMUTE_EXPECTATION: ReadonlyArray<readonly [number, number]> = [
	[10_000, 8],
	[100_000, 10],
	[10_000_000, 25],
];

/** Share of the streets' share of approval the commute takes. */
export const COMMUTE_SHARE_OF_STREETS = 0.5;

/** Months for what a district has lived with to move halfway to its commute as it is now. */
export const COMMUTE_MEMORY_MONTHS = 3;

/** Share of the gap to a district's commute as it is now that its memory closes each month. */
const COMMUTE_MEMORY = 1 - 0.5 ** (1 / COMMUTE_MEMORY_MONTHS);

/** Minutes residents expect to get to work in a city of `residents`. */
export function expectedCommute(residents: number): number {
	let [first] = COMMUTE_EXPECTATION;
	let last = COMMUTE_EXPECTATION[COMMUTE_EXPECTATION.length - 1];
	if (first === undefined || last === undefined) return 0;
	if (residents <= first[0]) return first[1];
	if (residents >= last[0]) return last[1];
	let previous = first;
	for (let point of COMMUTE_EXPECTATION) {
		if (residents <= point[0]) {
			let at = Math.log10(residents / previous[0]) / Math.log10(point[0] / previous[0]);
			return previous[1] + at * (point[1] - previous[1]);
		}
		previous = point;
	}
	return last[1];
}

/**
 * Satisfaction with a commute of `minutes` against the `expectation`: one half while it is met,
 * falling as it runs over in proportion, as streets do with their share of bad driving.
 */
export function commuteSatisfaction(minutes: number, expectation: number): number {
	if (minutes <= 0) return 0.5;
	return streetsSatisfaction(Math.min(1, expectation / minutes), 1);
}

/** Why a district is unhappy with its commute: too far even on empty roads, or the jams. */
export type CommuteComplaint = "distance" | "jams";

/** A district's commute as its residents judge it. */
export interface DistrictCommuteOpinion {
	district: number;
	residents: number;
	/** Door to door, one way, as measured now. */
	minutes: number;
	/** Of those, the ones jams add. */
	jammed: number;
	/** What residents have lived with lately, jam minutes counted twice. */
	lived: number;
	satisfaction: number;
	/** Null while the commute meets what residents expect. */
	complaint: CommuteComplaint | null;
}

/** The commute as the city's residents judge it, district by district. */
export interface CommuteOpinionReport {
	expectation: number;
	districts: DistrictCommuteOpinion[];
}

/**
 * Why a district's commute disappoints: `distance` when what it has lived with on empty roads
 * alone exceeds the expectation, `jams` otherwise; null while residents are content.
 */
export function commuteComplaint(
	free: number,
	satisfaction: number,
	expectation: number,
): CommuteComplaint | null {
	if (satisfaction >= 0.5) return null;
	return free > expectation ? "distance" : "jams";
}

/**
 * Each district's commute as its residents have lived with it lately, jam minutes counted twice,
 * judged against what a city of this size expects, for the government holding transportation,
 * weighted by residents; none unless the game judges commutes.
 */
function judgeCommute(
	world: World,
): { government: string; component: Component; share: number } | null {
	if (world.data.config.settings.commuteOpinion !== "judged") return null;
	let holder = holderOf(world.data, world.municipality, "transportation");
	let share = COMMUTE_SHARE_OF_STREETS * streetsShare(world.data.stats.population);
	if (holder === null || share <= 0) return null;
	let expectation = expectedCommute(world.data.stats.population);
	let memory = world.data.opinion.commute ?? {};
	let lived: Record<string, { felt: number; free: number }> = {};
	let districts: DistrictCommuteOpinion[] = [];
	for (let row of commuteMinutes(world)) {
		let today = { felt: row.minutes + row.jammed, free: row.minutes - row.jammed };
		let before = memory[row.district] ?? today;
		let now = {
			felt: before.felt + COMMUTE_MEMORY * (today.felt - before.felt),
			free: before.free + COMMUTE_MEMORY * (today.free - before.free),
		};
		lived[row.district] = now;
		let pleased = commuteSatisfaction(now.felt, expectation);
		districts.push({
			district: row.district,
			residents: row.residents,
			minutes: row.minutes,
			jammed: row.jammed,
			lived: now.felt,
			satisfaction: pleased,
			complaint: commuteComplaint(now.free, pleased, expectation),
		});
	}
	world.data.opinion.commute = lived;
	world.report("commute", { expectation, districts });
	let residents = districts.reduce((sum, district) => sum + district.residents, 0);
	if (residents <= 0) return null;
	let weigh = (value: (district: DistrictCommuteOpinion) => number) =>
		districts.reduce((sum, district) => sum + district.residents * value(district), 0) / residents;
	let component = {
		outcome: weigh((district) => district.lived),
		expectation,
		satisfaction: weigh((district) => district.satisfaction),
	};
	return { government: holder.id, component, share };
}

/**
 * Approval among adults: each adult band's weighted satisfaction with the components the
 * government answers for, averaged over the bands by their adults, with the streets and the
 * waste each taking their own share of it scaled by the band's weight for them. Null without adults.
 */
function approvalOf(
	cohorts: ReadonlyArray<number>,
	components: Map<ComponentId, number>,
	judged: Partial<Record<ComponentId, Component>>,
): number | null {
	let adults = 0;
	let total = 0;
	let perfect = JUDGED_AGAINST_PERFECT.filter((id) => judged[id] !== undefined);
	for (let [offset, weights] of BAND_WEIGHTS.entries()) {
		let count = cohorts[FIRST_ADULT_BAND + offset] ?? 0;
		let weighted = 0;
		let weightSum = 0;
		for (let [id, share] of components) {
			let component = judged[id];
			if (component === undefined || JUDGED_AGAINST_PERFECT.includes(id)) continue;
			let weight = weights[id] * share;
			weighted += weight * component.satisfaction;
			weightSum += weight;
		}
		let others = weightSum > 0 ? weighted / weightSum : null;
		let parts = 0;
		let judgedParts = 0;
		for (let id of perfect) {
			let part = (components.get(id) ?? 0) * weights[id];
			parts += part;
			judgedParts += part * (judged[id]?.satisfaction ?? 0.5);
		}
		let part = Math.min(1, parts);
		if (count === 0 || (others === null && part === 0)) continue;
		let own = parts > 0 ? judgedParts / parts : 0.5;
		let band = others === null ? own : (1 - part) * others + part * own;
		adults += count;
		total += count * band;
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
	let attributed = attribution(world, ids);
	let streets = judgeStreets(world);
	for (let [owner, { share }] of streets) {
		let components = attributed.get(owner) ?? new Map<ComponentId, number>();
		components.set("streets", share);
		attributed.set(owner, components);
	}
	let waste = judgeWaste(world);
	if (waste !== null) {
		let components = attributed.get(waste.government) ?? new Map<ComponentId, number>();
		components.set("waste", waste.share);
		attributed.set(waste.government, components);
	}
	let commute = judgeCommute(world);
	if (commute !== null) {
		let components = attributed.get(commute.government) ?? new Map<ComponentId, number>();
		components.set("commute", commute.share);
		attributed.set(commute.government, components);
	}
	let litter = judgeLitter(world);
	if (litter !== null) {
		let components = attributed.get(litter.government) ?? new Map<ComponentId, number>();
		components.set("litter", litter.share);
		attributed.set(litter.government, components);
	}
	for (let [government, components] of [...attributed].sort(([a], [b]) => a.localeCompare(b))) {
		let own = streets.get(government);
		let judgedHere = own === undefined ? { ...judged } : { ...judged, streets: own.component };
		if (waste !== null && waste.government === government) judgedHere.waste = waste.component;
		if (commute !== null && commute.government === government) {
			judgedHere.commute = commute.component;
		}
		if (litter !== null && litter.government === government) judgedHere.litter = litter.component;
		let approval = approvalOf(cohorts, components, judgedHere);
		if (approval === null) continue;
		let penalty = vetoPenalty(world, government);
		let river = riverApproval(world, government);
		let opinion: Opinion = {
			approval: Math.max(0, Math.min(1, approval - penalty + river)),
			components: Object.fromEntries([...components.keys()].map((id) => [id, judgedHere[id]])),
		};
		if (penalty > 0) opinion.vetoPenalty = penalty;
		if (river !== 0) opinion.river = river;
		world.data.opinion.governments[government] = opinion;
		world.changes.push({ type: "opinion", government, opinion: structuredClone(opinion) });
	}
}
