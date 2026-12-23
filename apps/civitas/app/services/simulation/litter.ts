/**
 * Street litter: what people drop where they walk, what sweeping and bins clear, and the habit a
 * city learns from its schools and campaigns. Dirt is kept per district and moved once a month;
 * residents judge it and it lowers land value a little, apart from uncollected household waste.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { homeDistricts } from "./catchment";
import { holderOf } from "./control";
import { toCentavos } from "./money";
import { policyFor } from "./policies";
import { basicWage } from "./wages";
import { districtOf } from "./zones";

/** How hard the city's crews sweep, city-wide. */
export type SweepingLevel = "none" | "basic" | "standard" | "intensive";

/** How many litter bins stand where people walk. */
export type BinLevel = "few" | "enough" | "many";

/** Why the dirtiest street is dirty, for the advisor's line. */
export type LitterCause = "under-swept" | "no-bins" | "habit" | "foot-traffic";

/** Litter as the city carries it from month to month. */
export interface LitterState {
	/** How littered each district is, 0 to 1, by district index; clean districts are absent. */
	dirt: Record<string, number>;
	/** How readily residents keep litter off the street, 0 to 1; 0.5 untaught. */
	habit: number;
	/** Bins standing, which raising the level pays for once and keeps renewing. */
	bins: number;
}

/** Share of the litter a district's foot traffic makes that each sweeping level clears. */
export const SWEEPING_COVERAGE: Readonly<Record<SweepingLevel, number>> = {
	none: 0,
	basic: 0.5,
	standard: 1,
	intensive: 1.4,
};

/** How much more litter reaches the street with each bin level than with enough bins. */
export const BIN_LITTERING: Readonly<Record<BinLevel, number>> = {
	few: 1.3,
	enough: 1,
	many: 0.85,
};

/** Bins each level stands, against enough. */
export const BIN_DENSITY: Readonly<Record<BinLevel, number>> = { few: 0.5, enough: 1, many: 1.5 };

/** People walking a district that one sweeper keeps clean at standard sweeping. */
export const PEOPLE_PER_SWEEPER = 1_500;

/** A sweeper's carts, trucks and fuel against the sweeper's own pay. */
export const SWEEPER_EQUIPMENT = 0.2;

/** People walking a district one bin serves at enough bins, its price and its life in months. */
export const PEOPLE_PER_BIN = 150;
export const BIN_PRICE = 400;
export const BIN_LIFE_MONTHS = 120;

/** What a habit campaign costs a year for each resident, in currency units. */
export const CAMPAIGN_PER_RESIDENT_YEAR = 4;

/**
 * Foot traffic at which a district's litter shows half as much as in a crowded centre: a thin
 * suburb's streets stay clean with little sweeping, a dense block's do not.
 */
export const DENSE_FOOTFALL = 8_000;

/** The habit of residents never taught, and the habit schools and a campaign can reach. */
export const HABIT_UNTAUGHT = 0.5;
export const HABIT_TAUGHT = 0.85;

/** How far living among litter lowers the habit residents drift towards, at fully dirty streets. */
export const HABIT_WORN = 0.3;

/** Years for the habit to close half its gap rising, as each school year grows up, and falling. */
export const HABIT_RISE_YEARS = 5;
export const HABIT_FALL_YEARS = 8;

/** The most litter a taught habit saves, against untaught residents, and the most a worn one adds. */
export const HABIT_SAVING = 0.6;

/** How much more people drop on a street already fully littered. */
export const LITTER_FEEDBACK = 0.5;

/** Share of the gap to its settled dirt a district closes each month. */
export const LITTER_SETTLING = 0.4;

/** Whether this game simulates street litter. */
export function litterSimulated(world: World): boolean {
	return world.data.config.settings.streetLitter === "simulated";
}

/** The city's sweeping level: basic until the player sets one, so a new town is swept. */
export function sweepingLevel(world: World): SweepingLevel {
	let policy = policyFor(world.data, world.municipality, "street-sweeping")?.policy;
	let level = policy?.split("/")[1];
	return level === "none" || level === "standard" || level === "intensive" ? level : "basic";
}

/** The city's bin level: enough until the player sets one. */
export function binLevel(world: World): BinLevel {
	let level = policyFor(world.data, world.municipality, "litter-bins")?.policy.split("/")[1];
	return level === "few" || level === "many" ? level : "enough";
}

/** Whether the city runs a habit campaign. */
export function campaigning(world: World): boolean {
	return (
		policyFor(world.data, world.municipality, "litter-campaign")?.policy === "litter-campaign/on"
	);
}

/**
 * The share of a district's litter its sweepers clear. A settlement the city does not serve can
 * answer 0 here once settlements exist.
 */
export function sweepingCoverage(world: World, _district: number): number {
	return SWEEPING_COVERAGE[sweepingLevel(world)];
}

/** Litter residents of `habit` drop against untaught residents: 0.4 taught, up to 1.6 worn. */
export function littering(habit: number): number {
	let taught = (habit - HABIT_UNTAUGHT) / (HABIT_TAUGHT - HABIT_UNTAUGHT);
	return Math.min(1 + HABIT_SAVING, Math.max(1 - HABIT_SAVING, 1 - HABIT_SAVING * taught));
}

/**
 * People walking each district on a working day: those living there, half of those working
 * there, and twice a bus line's boardings at each stop, so shops and stops gather the most.
 */
export function footfall(world: World): Map<number, number> {
	let walking = new Map<number, number>();
	let add = (district: number, people: number) => {
		if (people > 0) walking.set(district, (walking.get(district) ?? 0) + people);
	};
	for (let [district, residents] of homeDistricts(world)) add(district, residents);
	for (let building of world.buildings()) {
		if (building.workers > 0) add(districtOf(world, building), building.workers / 2);
	}
	for (let line of Object.values(world.data.transit?.lines ?? {})) {
		if (line.stops.length === 0) continue;
		let perStop = (2 * line.ridersPerDay) / line.stops.length;
		for (let stop of line.stops) {
			let node = world.data.roads.nodes[stop];
			if (node !== undefined) add(districtOf(world, node), perStop);
		}
	}
	return walking;
}

/** How much of a district's litter shows, from its foot traffic: little in a thin suburb. */
export function crowding(people: number): number {
	return people / (people + DENSE_FOOTFALL);
}

/**
 * Share of school-age children who sit in a staffed school, the ones a campaign's lessons
 * reach; a city with no pupils to teach has none.
 */
export function schooledShare(world: World): number {
	let { students, enrolled, staff } = world.data.stats.education;
	if (students <= 0) return 0;
	let staffed =
		staff === undefined || staff.needed <= 0 ? 1 : (staff.local + staff.regional) / staff.needed;
	return Math.min(1, enrolled / students) * Math.min(1, staffed);
}

/** Residents' share of the city's litter, weighted by where they live, 0 to 1. */
export function litterShare(world: World, dirt: Record<string, number>): number {
	let residents = 0;
	let dirty = 0;
	for (let [district, count] of homeDistricts(world)) {
		residents += count;
		dirty += count * (dirt[String(district)] ?? 0);
	}
	return residents > 0 ? dirty / residents : 0;
}

/** The habit residents drift towards: taught by a campaign in schools that work, worn by litter. */
export function habitTarget(world: World, campaign: boolean, share: number): number {
	let taught = campaign ? (HABIT_TAUGHT - HABIT_UNTAUGHT) * schooledShare(world) : 0;
	return Math.max(0, HABIT_UNTAUGHT + taught - HABIT_WORN * share);
}

/** The habit a month on, closing half its gap to `target` in five years rising or eight falling. */
export function nextHabit(habit: number, target: number): number {
	let years = target > habit ? HABIT_RISE_YEARS : HABIT_FALL_YEARS;
	return habit + (target - habit) * (1 - 0.5 ** (1 / (12 * years)));
}

/** A district's dirt a month on, moving towards what its sweeping leaves of what is dropped. */
export function nextDirt(dirt: number, crowded: number, dropped: number, coverage: number): number {
	let made = dropped * (1 + LITTER_FEEDBACK * dirt);
	let settled = made > 0 ? crowded * Math.min(1, Math.max(0, (made - coverage) / made)) : 0;
	return dirt + (settled - dirt) * LITTER_SETTLING;
}

/** A month of litter's costs, in currency units. */
export interface LitterCosts {
	sweeping: number;
	bins: number;
	campaign: number;
}

/**
 * The sweepers and bins the city's foot traffic calls for at these levels, and the campaign:
 * crews walk every street people use, so a town pays for its sweeping before litter shows.
 */
export function litterCosts(
	world: World,
	walking: Map<number, number>,
	state: LitterState,
): { costs: LitterCosts; bins: number } {
	let people = 0;
	for (let walkers of walking.values()) people += walkers;
	let sweepers = (SWEEPING_COVERAGE[sweepingLevel(world)] * people) / PEOPLE_PER_SWEEPER;
	let bins = Math.round((people / PEOPLE_PER_BIN) * BIN_DENSITY[binLevel(world)]);
	let installed = Math.max(0, bins - state.bins);
	let residents = world.data.stats.population;
	return {
		bins,
		costs: {
			sweeping: sweepers * basicWage(world) * (1 + SWEEPER_EQUIPMENT),
			bins: installed * BIN_PRICE + (bins * BIN_PRICE) / BIN_LIFE_MONTHS,
			campaign: campaigning(world) ? (residents * CAMPAIGN_PER_RESIDENT_YEAR) / 12 : 0,
		},
	};
}

/** What each level would cost this month, in currency units, for a player comparing them. */
export interface LevelCosts {
	sweeping: Record<SweepingLevel, number>;
	/** A month's replacements at each bin level, and the one-off cost of the bins it still lacks. */
	bins: Record<BinLevel, { monthly: number; install: number }>;
	campaign: number;
}

/** Every level's cost for today's foot traffic, from the same rates the month pays. */
export function levelCosts(
	world: World,
	walking: Map<number, number>,
	state: LitterState,
): LevelCosts {
	let people = 0;
	for (let walkers of walking.values()) people += walkers;
	let crew = (people / PEOPLE_PER_SWEEPER) * basicWage(world) * (1 + SWEEPER_EQUIPMENT);
	let sweeping = Object.fromEntries(
		Object.entries(SWEEPING_COVERAGE).map(([level, coverage]) => [level, coverage * crew]),
	) as Record<SweepingLevel, number>;
	let bins = Object.fromEntries(
		Object.entries(BIN_DENSITY).map(([level, density]) => {
			let count = Math.round((people / PEOPLE_PER_BIN) * density);
			let monthly = (count * BIN_PRICE) / BIN_LIFE_MONTHS;
			return [level, { monthly, install: Math.max(0, count - state.bins) * BIN_PRICE }];
		}),
	) as Record<BinLevel, { monthly: number; install: number }>;
	let campaign = (world.data.stats.population * CAMPAIGN_PER_RESIDENT_YEAR) / 12;
	return { sweeping, bins, campaign };
}

/** The longest a campaign's payback is looked ahead, in months. */
const PAYBACK_HORIZON = 30 * 12;

/**
 * Months until a campaign has saved, in total, more sweeping than it has cost, as the habit
 * rises towards `target` from `habit`: what the habit spares of today's sweeping against the
 * campaign's monthly cost; null when that takes longer than thirty years or nothing is swept.
 */
export function campaignPaysIn(
	habit: number,
	target: number,
	sweeping: number,
	campaign: number,
): number | null {
	if (campaign <= 0 || sweeping <= 0) return null;
	let balance = 0;
	let now = habit;
	for (let month = 1; month <= PAYBACK_HORIZON; month++) {
		now = nextHabit(now, target);
		balance += sweeping * (1 - Math.min(1, littering(now))) - campaign;
		if (balance >= 0) return month;
	}
	return null;
}

/** Pays a month of litter's costs from the account of whoever holds urban services. */
export function payLitter(world: World, costs: LitterCosts): void {
	let holder = holderOf(world.data, world.municipality, "urban-services");
	if (holder === null) return;
	let { external } = world.data.city;
	let reasons: ReadonlyArray<[keyof LitterCosts, string]> = [
		["sweeping", "street-sweeping"],
		["bins", "litter-bins"],
		["campaign", "litter-campaign"],
	];
	for (let [kind, reason] of reasons) {
		let amount = toCentavos(costs[kind]);
		if (amount > 0) world.transfer(holder.account, external, amount, reason);
	}
}

/** The street the advisor names: the busiest stretch of the most littered district people walk. */
export interface DirtiestStreet {
	segment: string;
	/** Its street's number, and the name a player gave it, if any. */
	street: string;
	name?: string;
	district: number;
	dirt: number;
	cause: LitterCause;
	/** Shops and mixed buildings open in its district. */
	shops: number;
	/** Whether a bus line stops in its district. */
	busStop: boolean;
	/** Days between sweeps at the city's level; null where nobody sweeps. */
	sweptEveryDays: number | null;
	/** Bins standing against those its foot traffic calls for. */
	binsShare: number;
	habit: number;
}

/** Days between sweeps of a street at each level. */
export const SWEPT_EVERY_DAYS: Readonly<Record<SweepingLevel, number | null>> = {
	none: null,
	basic: 3,
	standard: 1,
	intensive: 0.5,
};

/** A district's crews and bins at the city's levels, against standard sweeping and enough bins. */
export interface DistrictCoverage {
	sweeping: { have: number; need: number };
	bins: { have: number; need: number };
}

/** Littered segments' dirt below which the map leaves them untinted. */
const SEGMENT_SHOWN = 0.02;

/** A month of street litter as the city's services and residents saw it. */
export interface LitterReport {
	sweeping: SweepingLevel;
	bins: BinLevel;
	campaign: boolean;
	/** Residents' habit now, where it is heading, and the share of children it reaches in school. */
	habit: number;
	habitTarget: number;
	schooled: number;
	/** What the month cost, in currency units. */
	costs: LitterCosts;
	/** What every level would cost this month. */
	levelCosts: LevelCosts;
	/** Months until the campaign saves more sweeping than it costs; null without one or never. */
	campaignPaysIn: number | null;
	/** Residents' share of the city's litter, weighted by where they live. */
	share: number;
	/** How littered each district is, 0 to 1; clean districts are absent. */
	dirt: Record<string, number>;
	/**
	 * How littered each road segment is, 0 to 1, rounded to hundredths: its district's litter,
	 * from half on its quietest stretch to all of it on its busiest; clean segments are absent.
	 */
	segments: Record<string, number>;
	/** Each district people walk, by its crews and bins against what its foot traffic needs. */
	coverage: Record<string, DistrictCoverage>;
	dirtiest: DirtiestStreet | null;
}

/** Dirt below which a district counts as clean and leaves the saved state. */
const CLEAN = 0.005;

/** The month's litter: dirt and habit move, the city pays its crews, bins and campaign. */
export function litterMonth(world: World): LitterReport | null {
	if (!litterSimulated(world)) {
		delete world.data.litter;
		return null;
	}
	let state = world.data.litter ?? { dirt: {}, habit: HABIT_UNTAUGHT, bins: 0 };
	let walking = footfall(world);
	let dropped = littering(state.habit) * BIN_LITTERING[binLevel(world)];
	let dirt: Record<string, number> = {};
	for (let [district, people] of [...walking].sort((a, b) => a[0] - b[0])) {
		let next = nextDirt(
			state.dirt[String(district)] ?? 0,
			crowding(people),
			dropped,
			sweepingCoverage(world, district),
		);
		if (next >= CLEAN) dirt[String(district)] = next;
	}
	let share = litterShare(world, dirt);
	let campaign = campaigning(world);
	let target = habitTarget(world, campaign, share);
	let { costs, bins } = litterCosts(world, walking, state);
	payLitter(world, costs);
	world.data.litter = { dirt, habit: nextHabit(state.habit, target), bins };
	return {
		sweeping: sweepingLevel(world),
		bins: binLevel(world),
		campaign,
		habit: world.data.litter.habit,
		habitTarget: target,
		schooled: schooledShare(world),
		costs,
		levelCosts: levelCosts(world, walking, state),
		campaignPaysIn: campaignPaysIn(state.habit, target, costs.sweeping, costs.campaign),
		share,
		dirt,
		segments: segmentDirt(world, dirt),
		coverage: districtCoverage(world, walking),
		dirtiest: dirtiestStreet(world, dirt, walking, state.habit),
	};
}

/** Each littered district's segments, the busiest carrying its full litter and the quietest half. */
function segmentDirt(world: World, dirt: Record<string, number>): Record<string, number> {
	let byDistrict = new Map<number, Array<{ id: string; flow: number }>>();
	for (let segment of Object.values(world.data.roads.segments)) {
		let node = world.data.roads.nodes[segment.from];
		if (node === undefined) continue;
		let district = districtOf(world, node);
		if (dirt[String(district)] === undefined) continue;
		let list = byDistrict.get(district) ?? [];
		list.push({ id: segment.id, flow: segment.flow });
		byDistrict.set(district, list);
	}
	let segments: Record<string, number> = {};
	for (let [district, list] of byDistrict) {
		let level = dirt[String(district)] ?? 0;
		let busiest = Math.max(...list.map((segment) => segment.flow));
		for (let segment of list) {
			let busy = busiest > 0 ? segment.flow / busiest : 1;
			let value = Math.round(level * (0.5 + 0.5 * busy) * 100) / 100;
			if (value >= SEGMENT_SHOWN) segments[segment.id] = value;
		}
	}
	return segments;
}

/** Crews and bins per district: standard sweeping and enough bins are what it needs. */
function districtCoverage(
	world: World,
	walking: Map<number, number>,
): Record<string, DistrictCoverage> {
	let coverage: Record<string, DistrictCoverage> = {};
	for (let [district, people] of [...walking].sort((a, b) => a[0] - b[0])) {
		let crews = people / PEOPLE_PER_SWEEPER;
		let bins = people / PEOPLE_PER_BIN;
		coverage[String(district)] = {
			sweeping: {
				have: Math.round(crews * sweepingCoverage(world, district) * 10) / 10,
				need: Math.round(crews * 10) / 10,
			},
			bins: { have: Math.round(bins * BIN_DENSITY[binLevel(world)]), need: Math.round(bins) },
		};
	}
	return coverage;
}

/** Shops open in `district` and whether any bus line stops there. */
function streetLife(world: World, district: number): { shops: number; busStop: boolean } {
	let shops = 0;
	for (let building of world.buildings()) {
		let category = world.content.buildings[building.type]?.category;
		if (category !== "commercial" && category !== "mixed") continue;
		if (building.status === "operating" && districtOf(world, building) === district) shops++;
	}
	let busStop = Object.values(world.data.transit?.lines ?? {}).some((line) =>
		line.stops.some((stop) => {
			let node = world.data.roads.nodes[stop];
			return node !== undefined && districtOf(world, node) === district;
		}),
	);
	return { shops, busStop };
}

/** Dirt above which a district's busiest street is worth the advisor's mention. */
export const NOTICEABLE_LITTER = 0.15;

/**
 * The busiest segment of the district whose litter the most people walk through, and why it is
 * littered: crews that cannot keep up, too few bins, an untaught habit, or crowds alone.
 */
function dirtiestStreet(
	world: World,
	dirt: Record<string, number>,
	walking: Map<number, number>,
	habit: number,
): DirtiestStreet | null {
	let worst: { district: number; dirt: number; weight: number } | null = null;
	for (let [key, value] of Object.entries(dirt)) {
		let weight = value * (walking.get(Number(key)) ?? 0);
		if (value >= NOTICEABLE_LITTER && (worst === null || weight > worst.weight)) {
			worst = { district: Number(key), dirt: value, weight };
		}
	}
	if (worst === null) return null;
	let busiest: { id: string; street: string; name?: string; flow: number } | null = null;
	for (let segment of Object.values(world.data.roads.segments)) {
		let node = world.data.roads.nodes[segment.from];
		if (node === undefined || districtOf(world, node) !== worst.district) continue;
		if (busiest === null || segment.flow > busiest.flow) busiest = segment;
	}
	if (busiest === null) return null;
	return {
		segment: busiest.id,
		street: busiest.street,
		...(busiest.name === undefined ? {} : { name: busiest.name }),
		district: worst.district,
		dirt: worst.dirt,
		cause: litterCause(world, habit),
		...streetLife(world, worst.district),
		sweptEveryDays: SWEPT_EVERY_DAYS[sweepingLevel(world)],
		binsShare: BIN_DENSITY[binLevel(world)],
		habit,
	};
}

/** Why litter outruns the city: the first of crews, bins and habit that falls short, else crowds. */
function litterCause(world: World, habit: number): LitterCause {
	if (SWEEPING_COVERAGE[sweepingLevel(world)] < littering(habit)) return "under-swept";
	if (binLevel(world) === "few") return "no-bins";
	if (habit < HABIT_UNTAUGHT - 0.05) return "habit";
	return "foot-traffic";
}
