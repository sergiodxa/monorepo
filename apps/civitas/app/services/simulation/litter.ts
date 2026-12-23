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
import { neighbourhoodOf } from "./neighbourhoods";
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
	/** Districts the player set apart from the city's levels; any other district follows the city. */
	districts?: Record<string, DistrictLevels>;
}

/** A district's own levels; a level left out follows the city's. */
export interface DistrictLevels {
	sweeping?: SweepingLevel;
	bins?: BinLevel;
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

/** The sweeping `district` gets: its own level where the player set one, else the city's. */
export function districtSweeping(world: World, district: number): SweepingLevel {
	return world.data.litter?.districts?.[String(district)]?.sweeping ?? sweepingLevel(world);
}

/** The bins `district` gets: its own level where the player set one, else the city's. */
export function districtBins(world: World, district: number): BinLevel {
	return world.data.litter?.districts?.[String(district)]?.bins ?? binLevel(world);
}

/**
 * The share of a district's litter its sweepers clear. A settlement the city does not serve can
 * answer 0 here once settlements exist.
 */
export function sweepingCoverage(world: World, district: number): number {
	return SWEEPING_COVERAGE[districtSweeping(world, district)];
}

/**
 * Gives `district` its own sweeping or bins: null returns a level to the city's, and a level
 * left out keeps what it had; a district with neither follows the city again.
 */
export function setDistrictLevels(
	world: World,
	district: number,
	levels: { sweeping?: SweepingLevel | null; bins?: BinLevel | null },
): void {
	let state = world.data.litter ?? { dirt: {}, habit: HABIT_UNTAUGHT, bins: 0 };
	let key = String(district);
	let own: DistrictLevels = { ...state.districts?.[key] };
	if (levels.sweeping === null) delete own.sweeping;
	else if (levels.sweeping !== undefined) own.sweeping = levels.sweeping;
	if (levels.bins === null) delete own.bins;
	else if (levels.bins !== undefined) own.bins = levels.bins;
	let districts = { ...state.districts };
	if (own.sweeping === undefined && own.bins === undefined) delete districts[key];
	else districts[key] = own;
	world.data.litter = { ...state, districts };
	if (Object.keys(districts).length === 0) delete world.data.litter.districts;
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
	let sweepers = 0;
	let wanted = 0;
	for (let [district, people] of walking) {
		sweepers += (sweepingCoverage(world, district) * people) / PEOPLE_PER_SWEEPER;
		wanted += (people / PEOPLE_PER_BIN) * BIN_DENSITY[districtBins(world, district)];
	}
	let bins = Math.round(wanted);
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

/**
 * What each city-wide level would cost this month, in currency units, for a player comparing
 * them: the districts with levels of their own keep them.
 */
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
	let own = state.districts ?? {};
	let following = { sweeping: 0, bins: 0 };
	let fixed = { sweeping: 0, bins: 0 };
	for (let [district, people] of walking) {
		let levels = own[String(district)];
		if (levels?.sweeping === undefined) following.sweeping += people;
		else fixed.sweeping += SWEEPING_COVERAGE[levels.sweeping] * people;
		if (levels?.bins === undefined) following.bins += people;
		else fixed.bins += BIN_DENSITY[levels.bins] * people;
	}
	let crew = basicWage(world) * (1 + SWEEPER_EQUIPMENT);
	let sweeping = mapLevels(SWEEPING_COVERAGE, (coverage) => {
		return ((coverage * following.sweeping + fixed.sweeping) / PEOPLE_PER_SWEEPER) * crew;
	});
	let bins = mapLevels(BIN_DENSITY, (density) => {
		let count = Math.round((density * following.bins + fixed.bins) / PEOPLE_PER_BIN);
		let monthly = (count * BIN_PRICE) / BIN_LIFE_MONTHS;
		return { monthly, install: Math.max(0, count - state.bins) * BIN_PRICE };
	});
	let campaign = (world.data.stats.population * CAMPAIGN_PER_RESIDENT_YEAR) / 12;
	return { sweeping, bins, campaign };
}

/** `table` with every level's value passed through `cost`. */
function mapLevels<Level extends string, Cost>(
	table: Readonly<Record<Level, number>>,
	cost: (value: number) => Cost,
): Record<Level, Cost> {
	let costs = {} as Record<Level, Cost>;
	for (let level of Object.keys(table) as Level[]) costs[level] = cost(table[level]);
	return costs;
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
	/** The neighbourhood holding most of its district's homes and jobs; "" where none is named. */
	neighbourhood: string;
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

/**
 * A district's crews and bins against standard sweeping and enough bins, the levels it gets,
 * whether the player set them apart from the city's, and what each level would cost it a month.
 */
export interface DistrictCoverage {
	/** The neighbourhood holding most of its homes and jobs; "" where none is named. */
	neighbourhood: string;
	sweeping: { have: number; need: number; level: SweepingLevel; own: boolean };
	bins: { have: number; need: number; level: BinLevel; own: boolean };
	costs: {
		sweeping: Record<SweepingLevel, number>;
		/** A month's replacements, and the one-off cost of bins beyond what its level has now. */
		bins: Record<BinLevel, { monthly: number; install: number }>;
	};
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
	let dirt: Record<string, number> = {};
	for (let [district, people] of [...walking].sort((a, b) => a[0] - b[0])) {
		let dropped = littering(state.habit) * BIN_LITTERING[districtBins(world, district)];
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
	let names = districtNames(world);
	payLitter(world, costs);
	world.data.litter = { dirt, habit: nextHabit(state.habit, target), bins };
	if (state.districts !== undefined) world.data.litter.districts = state.districts;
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
		coverage: districtCoverage(world, walking, names),
		dirtiest: dirtiestStreet(world, dirt, walking, state.habit, names),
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

/** Each district's name for players: the neighbourhood holding most of its people. */
function districtNames(world: World): Map<number, string> {
	let weights = new Map<number, Map<string, number>>();
	for (let building of world.buildings()) {
		let people = building.residents + building.workers;
		let name = people > 0 ? neighbourhoodOf(world, building)?.name : undefined;
		if (name === undefined) continue;
		let district = districtOf(world, building);
		let names = weights.get(district) ?? new Map<string, number>();
		names.set(name, (names.get(name) ?? 0) + people);
		weights.set(district, names);
	}
	let named = new Map<number, string>();
	for (let [district, names] of weights) {
		let best = [...names].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
		if (best !== undefined) named.set(district, best[0]);
	}
	return named;
}

/** Crews and bins per district: standard sweeping and enough bins are what it needs. */
function districtCoverage(
	world: World,
	walking: Map<number, number>,
	names: Map<number, string>,
): Record<string, DistrictCoverage> {
	let coverage: Record<string, DistrictCoverage> = {};
	let crew = basicWage(world) * (1 + SWEEPER_EQUIPMENT);
	for (let [district, people] of [...walking].sort((a, b) => a[0] - b[0])) {
		let own = world.data.litter?.districts?.[String(district)];
		let crews = people / PEOPLE_PER_SWEEPER;
		let bins = people / PEOPLE_PER_BIN;
		let sweeping = districtSweeping(world, district);
		let level = districtBins(world, district);
		let standing = Math.round(bins * BIN_DENSITY[level]);
		coverage[String(district)] = {
			neighbourhood: names.get(district) ?? "",
			sweeping: {
				have: Math.round(crews * SWEEPING_COVERAGE[sweeping] * 10) / 10,
				need: Math.round(crews * 10) / 10,
				level: sweeping,
				own: own?.sweeping !== undefined,
			},
			bins: { have: standing, need: Math.round(bins), level, own: own?.bins !== undefined },
			costs: {
				sweeping: mapLevels(SWEEPING_COVERAGE, (share) => share * crews * crew),
				bins: mapLevels(BIN_DENSITY, (density) => {
					let count = Math.round(bins * density);
					let install = Math.max(0, count - standing) * BIN_PRICE;
					return { monthly: (count * BIN_PRICE) / BIN_LIFE_MONTHS, install };
				}),
			},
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
	names: Map<number, string>,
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
		neighbourhood: names.get(worst.district) ?? "",
		dirt: worst.dirt,
		cause: litterCause(world, habit, worst.district),
		...streetLife(world, worst.district),
		sweptEveryDays: SWEPT_EVERY_DAYS[districtSweeping(world, worst.district)],
		binsShare: BIN_DENSITY[districtBins(world, worst.district)],
		habit,
	};
}

/** Why litter outruns a district: the first of crews, bins and habit that falls short, else crowds. */
function litterCause(world: World, habit: number, district: number): LitterCause {
	if (sweepingCoverage(world, district) < littering(habit)) return "under-swept";
	if (districtBins(world, district) === "few") return "no-bins";
	if (habit < HABIT_UNTAUGHT - 0.05) return "habit";
	return "foot-traffic";
}
