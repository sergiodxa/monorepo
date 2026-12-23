/**
 * Municipal waste by district: what each district's homes and workplaces throw away a day, which
 * depot collects it and which landfill or dump takes it, and the backlog left where trucks run
 * short. Everything works on districts and travel times, so a million residents cost a few
 * thousand districts a day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CareKind } from "./care-kinds";
import type { Capabilities } from "./catalog";
import type { Building } from "./types";
import type { World } from "./world";

import { activeAgreement, proposeAgreement, regionalGrantor } from "./agreements";
import { DAY, MONTH } from "./calendar";
import { noKinds } from "./care-kinds";
import { homeDistricts } from "./catchment";
import { compareIds } from "./graph";
import { toCentavos } from "./money";
import { CLASS_INCOME } from "./social-classes";
import { figuresOf } from "./technology";
import { runningCost, wageRates } from "./wages";
import { districtOf, travelSkims } from "./zones";

/** Tonnes one collection truck gathers in a day: two loads of a 6 t compactor. */
export const TRUCK_TONNES_PER_DAY = 12;

/** Tonnes one truck carries per trip, which sets how many trips a district's waste takes. */
export const TRUCK_PAYLOAD = 6;

/** Depots a district's waste may go to, nearest first, which bounds a day's work at any size. */
const DEPOTS_PER_DISTRICT = 4;

/** Kilograms a resident's home throws away a day, at a middle-class income. */
export const HOME_KG_PER_RESIDENT = 0.6;

/** Kilograms a job in a shop, office, school or clinic throws away a day. */
export const WORKPLACE_KG_PER_JOB = 0.8;

/** Kilograms a factory job throws away a day: its offices and canteen; process waste stays inside. */
export const INDUSTRY_KG_PER_JOB = 1.5;

/** How steeply a household's waste follows its income, which puts the top class near twice the poorest. */
const INCOME_ELASTICITY = 0.2;

/** The income, in baskets, at which a resident throws away `HOME_KG_PER_RESIDENT`. */
const REFERENCE_BASKETS = 2;

/** Share of an incinerator's intake left as ash, which goes on to a landfill or dump. */
export const ASH_SHARE = 0.25;

/** Steps an incinerator's day of burning is rounded to before it sets its power and smoke. */
const FEED_STEPS = 20;

/**
 * Share of its rating an incinerator ran at on the last day, from what the trucks brought it,
 * in steps of 5%; 1 for any building that burns no waste.
 */
export function wasteFeed(world: World, building: Building, capabilities: Capabilities): number {
	let capacity = capabilities.wasteBurning ?? 0;
	if (capacity <= 0) return 1;
	if (!wasteCollected(world)) return 0;
	let burned = world.data.waste?.burned?.[building.id] ?? 0;
	return Math.round(Math.min(1, burned / capacity) * FEED_STEPS) / FEED_STEPS;
}

/** What a sorting plant earns for a tonne of materials it sells, in currency units. */
export const RECYCLED_MATERIAL_PRICE = 50;

/** What the region charges a tonne to collect and bury a city's waste, in currency units. */
export const REGIONAL_PRICE_PER_TONNE = 80;

/** Days a newly collected city's waste may wait before any backlog is kept. */
export const GRACE_DAYS = 30;

/** Everything the waste service keeps between days, saved with the game. */
export interface WasteState {
	/** Tonnes waiting in each district, by district index; districts with none are absent. */
	backlog: Record<string, number>;
	/** Tonnes each landfill or dump has taken, by building id. */
	filled: Record<string, number>;
	/** Tonnes the region collected since the month began. */
	regional: number;
	/** Tonnes the region collected in the month just closed, which its agreement bills. */
	regionalLastMonth: number;
	/** The month `regional` counts, so the first day of the next one closes it. */
	month: number;
	/** Until this minute a city that just started collecting keeps no backlog. */
	graceUntil: number;
	/** The last day collected, so a restored game collects each day once. */
	day: number;
	/** Each district's assignment on the last day collected, for trucks on the roads. */
	routes: WasteRoute[];
	/**
	 * How dirty each district with waste lying about is, from 0 to 1, by district index; clean
	 * districts are absent. Saves from before dirt start clean.
	 */
	dirt?: Record<string, number>;
	/** Share of the last day's waste that passed through a sorting plant. */
	sorted?: number;
	/** Tonnes each incinerator burned on the last day, by building id. */
	burned?: Record<string, number>;
	/** Tonnes a day each district burns of the waste piled in it, by district index. */
	burning?: Record<string, number>;
	/**
	 * Children's extra care from living among waste, as a share of their primary and emergency
	 * visits at its worst, built up and eased over months.
	 */
	illness?: number;
}

/** One district's collection on a day: which depot's trucks served it and where they unloaded. */
export interface WasteRoute {
	district: number;
	depotDistrict: number;
	destinationDistrict: number;
	tonnes: number;
	/** What a sorting plant at the destination sent on to its landfill or dump. */
	onward?: { district: number; tonnes: number };
}

/** Truck passes a day between two districts, which traffic routes as heavy vehicles. */
export interface HeavyTrip {
	from: number;
	to: number;
	perDay: number;
}

/** The waste service's day as the page and advisors read it. */
export interface WasteReport {
	/** Tonnes made a day across the city. */
	made: number;
	/** Tonnes the city's own trucks collected, and the region collected, on the last day. */
	collected: number;
	regional: number;
	/** Tonnes waiting across the city. */
	backlog: number;
	/** Districts with waste waiting, worst first: how many days of their own waste wait. */
	districts: { district: number; days: number }[];
	/** Each depot's trucks in use on the last day, as a share of what they can collect. */
	depots: { building: string; use: number }[];
	/**
	 * Each landfill or dump's fill, as a share of what it holds, and the years until it is full at
	 * the last day's intake; null while nothing goes in.
	 */
	sites: SiteReport[];
	/** Each sorting plant's and incinerator's use on the last day, as a share of what it can take. */
	plants: PlantReport[];
	/** Share of the last day's waste sorted for recycling. */
	sorted: number;
	/** Tonnes the city's incinerators burned on the last day. */
	burned: number;
	/** Tonnes a day the city's own trucks can collect, counting depots with somewhere to unload. */
	capacity: number;
	/** What the last day's waste costs a month from the region, and from the city's own service. */
	quote: WasteQuote;
	/** Whether a regional agreement collects what the city's trucks leave. */
	regionalService: boolean;
	/** How dirty each district is, 0 to 1, by district index; clean districts are absent. */
	dirt: Record<string, number>;
	/** Residents' share of the city's dirt, weighted by where they live, 0 to 1. */
	dirtShare: number;
}

/** A landfill or dump on the last day, with what a month of running it costs at that intake. */
export interface SiteReport {
	building: string;
	type: string;
	fill: number;
	yearsLeft: number | null;
	/** Tonnes it took on the last day. */
	received: number;
	/** Upkeep, wages and burial by the tonne at the last day's intake for a month, in centavos. */
	monthly: number;
}

/**
 * A sorting plant or incinerator on the last day: what it took and can take a day, what a month
 * at that pace costs and earns, and what it keeps out of the landfill. A plant whose rejects have
 * nowhere to go takes nothing.
 */
export interface PlantReport {
	building: string;
	use: number;
	/** Tonnes it took on the last day, and tonnes a day it can take. */
	received: number;
	capacity: number;
	/** Upkeep, wages and handling by the tonne at the last day's intake for a month, in centavos. */
	monthly: number;
	/** Tonnes a day sold as materials or burned away, which never reach a landfill. */
	diverted: number;
	/** A sorting plant's material sales for a month at the last day's pace, in centavos. */
	earned?: number;
	/** An incinerator's smoke a day at the feed it runs on, in kilograms, as the air sees it. */
	smoke?: { pm25: number; nox: number };
	/** An incinerator's electricity at the feed it runs on, as the grid sees it. */
	electricity?: number;
}

/** A month of the city's waste priced both ways, in currency units, staff included. */
export interface WasteQuote {
	regional: number;
	/** Null while the city cannot yet build a depot and somewhere to unload. */
	own: number | null;
}

/** A building's full monthly cost and the tonnes a day it handles, for pricing a service. */
interface Priced {
	cost: number;
	tonnes: number;
}

/**
 * What `tonnes` a day cost a month from the region against the cheapest mix of the depots the
 * city can build today, and the landfill it can build (else an open dump) with its per-tonne
 * burial, at this month's wages and the catalog's upkeep.
 */
export function wasteQuote(world: World, tonnes: number): WasteQuote {
	let rates = wageRates(world);
	let priced = (type: string, tonnesOf: (capabilities: Capabilities) => number) => {
		let cost = runningCost(world, type, rates);
		let capabilities = world.content.buildings[type]?.capabilities ?? {};
		return cost === null
			? null
			: { cost: cost.upkeep + cost.wages, tonnes: tonnesOf(capabilities) };
	};
	let trucks = (capabilities: Capabilities) =>
		(capabilities.wasteTrucks ?? 0) * TRUCK_TONNES_PER_DAY;
	let depots = depotCost(tonnes, priced("wasteDepot", trucks), priced("wasteDepotLarge", trucks));
	let site = ["landfill", "openDump"]
		.map((type) => ({ type, priced: priced(type, () => 0) }))
		.find((each) => each.priced !== null);
	let regional = tonnes * DAYS_PER_MONTH * REGIONAL_PRICE_PER_TONNE;
	if (depots === null || site === undefined || site.priced === null) return { regional, own: null };
	let perTonne = world.content.buildings[site.type]?.capabilities.wastePerTonne ?? 0;
	let burial = tonnes > 0 ? site.priced.cost + tonnes * DAYS_PER_MONTH * perTonne : 0;
	return { regional, own: depots + burial };
}

/**
 * The monthly cost of enough depots for `tonnes` a day: large ones while they fill, then small
 * ones up to the price of one more large; null when neither size can be built.
 */
function depotCost(tonnes: number, small: Priced | null, large: Priced | null): number | null {
	let fits = (each: Priced | null): each is Priced => each !== null && each.tonnes > 0;
	let only = (each: Priced) => Math.ceil(tonnes / each.tonnes) * each.cost;
	if (!fits(small) && !fits(large)) return null;
	if (tonnes <= 0) return 0;
	if (!fits(large)) return fits(small) ? only(small) : null;
	if (!fits(small)) return only(large);
	let larges = Math.floor(tonnes / large.tonnes);
	let rest = tonnes - larges * large.tonnes;
	let smalls = Math.ceil(rest / small.tonnes) * small.cost;
	return larges * large.cost + Math.min(smalls, rest > 0 ? large.cost : 0);
}

/** Days in a game month, which a day's tonnes multiply into a month's bill. */
const DAYS_PER_MONTH = MONTH / DAY;

/** Whether `world` plays with waste collected. */
export function wasteCollected(world: World): boolean {
	return world.data.config.settings.waste === "collected";
}

/** A fresh waste state for a city that starts collecting at `now`, with its grace month ahead. */
export function startWaste(now: number): WasteState {
	return {
		backlog: {},
		filled: {},
		regional: 0,
		regionalLastMonth: 0,
		month: Math.floor(now / MONTH),
		graceUntil: now + GRACE_DAYS * DAY,
		day: Math.floor(now / DAY) - 1,
		routes: [],
	};
}

/**
 * Starts collecting a city's waste: its grace month begins, and the government running the region
 * around it is asked to collect and bury it for `REGIONAL_PRICE_PER_TONNE` until the city's own
 * trucks take over or a party ends the agreement.
 */
export function beginWaste(world: World): void {
	world.data.waste = startWaste(world.data.time);
	askRegionForWaste(world);
}

/** Asks the government running the region to collect what the city's own trucks leave. */
export function askRegionForWaste(world: World): void {
	let client = world.data.player.government;
	let provider = regionalGrantor(world);
	if (provider === null || provider === client) return;
	let terms = { provider, client, pricePerTonne: REGIONAL_PRICE_PER_TONNE };
	proposeAgreement(world, client, provider, "waste-collection", terms);
}

/**
 * Collects the day's waste once a day while the game collects it, reporting the day to the page
 * and advisors. The first day of a month closes the last one's regional tonnes, which the
 * region's agreement bills later in the same tick.
 */
export function runWasteDay(world: World): void {
	let state = world.data.waste;
	if (!wasteCollected(world) || state === undefined) return;
	let day = Math.floor(world.data.time / DAY);
	if (state.day >= day) return;
	state.day = day;
	let month = Math.floor(world.data.time / MONTH);
	if (month !== state.month) {
		state.regionalLastMonth = state.regional;
		state.regional = 0;
		state.month = month;
		let illness = state.illness ?? 0;
		state.illness = illness + (dirtShare(world, state) - illness) / ILLNESS_MONTHS;
	}
	let regional = activeAgreement(world, world.data.player.government, "waste-collection");
	world.report("waste", collectDay(world, state, regional !== undefined));
}

/** Days of a district's own waste left waiting that nobody notices yet. */
export const UNNOTICED_DAYS = 2;

/** Days of waiting waste at which a district is as dirty as it gets. */
export const FILTHY_DAYS = 14;

/** Days for a district's dirt to cover about two thirds of the way to what its backlog calls for. */
const DIRT_DAYS = 5;

/** Days of backlog past which residents burn some of what piles up. */
export const BURNING_DAYS = 7;

/** Share of a district's daily waste its residents burn once it has waited past `BURNING_DAYS`. */
export const BURNED_SHARE = 0.2;

/** Kilograms of PM2.5 and of NOx a tonne of household waste gives off burned in the open. */
export const BURNING_EMISSIONS = { pm25: 8, nox: 3 };

/** Months for children's health to cover about two thirds of the way to what the dirt calls for. */
const ILLNESS_MONTHS = 6;

/** Children's extra primary visits and emergencies in a district as dirty as it gets. */
export const DIRTY_CHILD_CARE = 0.3;

/** Adults' extra primary visits in a district as dirty as it gets: a fifth of children's. */
export const DIRTY_ADULT_CARE = 0.06;

/**
 * Moves each district's dirt a day towards what its backlog calls for, nothing up to
 * `UNNOTICED_DAYS` and all of it at `FILTHY_DAYS`, and lists the districts burning waste.
 */
function soil(state: WasteState, made: Map<number, number>): void {
	let dirt: Record<string, number> = {};
	let burning: Record<string, number> = {};
	let keys = new Set([...Object.keys(state.dirt ?? {}), ...Object.keys(state.backlog)]);
	for (let key of [...keys].sort((a, b) => Number(a) - Number(b))) {
		let daily = made.get(Number(key)) ?? 0;
		let waiting = state.backlog[key] ?? 0;
		let days = daily > 0 ? waiting / daily : Math.sign(waiting) * FILTHY_DAYS;
		let target = Math.min(1, Math.max(0, (days - UNNOTICED_DAYS) / (FILTHY_DAYS - UNNOTICED_DAYS)));
		let before = state.dirt?.[key] ?? 0;
		let now = before + (target - before) / DIRT_DAYS;
		if (now >= 0.001) dirt[key] = Math.round(now * 1_000) / 1_000;
		if (days > BURNING_DAYS && daily > 0) {
			burning[key] = Math.round(daily * BURNED_SHARE * 10) / 10;
		}
	}
	state.dirt = dirt;
	state.burning = burning;
}

/** Residents' share of the city's dirt, each district's dirt weighted by the people living in it. */
export function dirtShare(world: World, state: WasteState | undefined = world.data.waste): number {
	let dirt = state?.dirt ?? {};
	if (Object.keys(dirt).length === 0) return 0;
	let residents = 0;
	let dirty = 0;
	for (let [district, count] of homeDistricts(world)) {
		residents += count;
		dirty += count * (dirt[String(district)] ?? 0);
	}
	return residents > 0 ? dirty / residents : 0;
}

/**
 * Residents' extra care a month from living among waste, as the dirt they live with has built
 * up: children's primary and emergency need raised by up to `DIRTY_CHILD_CARE`, adults' primary
 * need by up to `DIRTY_ADULT_CARE`; zero in a clean city or a game without waste.
 */
export function dirtyCare(
	world: World,
	childNeed: Record<CareKind, number>,
	adultNeed: Record<CareKind, number> = noKinds(),
) {
	let extra = noKinds();
	let illness = wasteCollected(world) ? (world.data.waste?.illness ?? 0) : 0;
	if (illness <= 0) return extra;
	extra.primary =
		(childNeed.primary * DIRTY_CHILD_CARE + adultNeed.primary * DIRTY_ADULT_CARE) * illness;
	extra.emergency = childNeed.emergency * DIRTY_CHILD_CARE * illness;
	return extra;
}

/** Kilograms a resident of each class throws away a day, richer classes more. */
const HOME_KG_BY_CLASS: ReadonlyArray<number> = CLASS_INCOME.map(
	(baskets) => HOME_KG_PER_RESIDENT * (baskets / REFERENCE_BASKETS) ** INCOME_ELASTICITY,
);

/** Kilograms `building` throws away a day from its residents by class and its jobs. */
export function buildingWasteKg(building: Building, capabilities: Capabilities, category: string) {
	let homes = 0;
	if (building.classes !== undefined && building.classes.length > 0) {
		building.classes.forEach((count, index) => {
			homes += count * (HOME_KG_BY_CLASS[index] ?? HOME_KG_PER_RESIDENT);
		});
	} else homes = building.residents * HOME_KG_PER_RESIDENT;
	let jobs = Math.min(building.workers, capabilities.jobs ?? 0);
	let perJob = category === "industrial" ? INDUSTRY_KG_PER_JOB : WORKPLACE_KG_PER_JOB;
	return homes + jobs * perJob;
}

/** Each world's waste made by district, measured once a day. */
const MADE = new WeakMap<World, { day: number; made: Map<number, number> }>();

/**
 * Tonnes each district makes a day, from its buildings' residents and workers as they stand that
 * day, so a game loaded mid-week collects exactly what the running one does.
 */
export function wasteByDistrict(world: World): Map<number, number> {
	let day = Math.floor(world.data.time / DAY);
	let cached = MADE.get(world);
	if (cached !== undefined && cached.day === day) return cached.made;
	let made = new Map<number, number>();
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		let type = world.content.buildings[building.type];
		if (type === undefined) continue;
		let kg = buildingWasteKg(
			building,
			figuresOf(building, world.content).capabilities,
			type.category,
		);
		if (kg <= 0) continue;
		let district = districtOf(world, building);
		made.set(district, (made.get(district) ?? 0) + kg / 1_000);
	}
	MADE.set(world, { day, made });
	return made;
}

/** A depot as one day's collection sees it. */
interface Depot {
	building: Building;
	district: number;
	/** Tonnes it may still collect today. */
	room: number;
	capacity: number;
	/** Sorting plants and then landfills or dumps, each list nearest first. */
	plants: Plant[];
	sites: Site[];
}

/** A landfill or dump as one day's collection sees it. */
interface Site {
	building: Building;
	district: number;
	/** Tonnes it may still take. */
	room: number;
	perTonne: number;
}

/** A sorting plant or an incinerator as one day's collection sees it. */
interface Plant {
	building: Building;
	district: number;
	/** Whether it burns what it takes rather than sorting it. */
	burns: boolean;
	/** Tonnes it may still take today. */
	room: number;
	capacity: number;
	/** Share of what it takes that it sells as materials or burns away; the rest goes on to `site`. */
	diverted: number;
	perTonne: number;
	/** The landfill or dump nearest it with room, which takes what it rejects. */
	site: Site | null;
}

/** The player government's operating depots, sorting plants and sites with room, in id order. */
function facilities(world: World): { depots: Depot[]; plants: Plant[]; sites: Site[] } {
	let owner = world.data.governments[world.data.player.government]?.account;
	let state = world.data.waste;
	let depots: Depot[] = [];
	let plants: Plant[] = [];
	let sites: Site[] = [];
	for (let building of world.buildings()) {
		if (building.status !== "operating" || building.owner !== owner) continue;
		let capabilities = figuresOf(building, world.content).capabilities;
		let district = districtOf(world, building);
		let trucks = capabilities.wasteTrucks ?? 0;
		if (trucks > 0) {
			let capacity = trucks * TRUCK_TONNES_PER_DAY;
			depots.push({ building, district, room: capacity, capacity, plants: [], sites: [] });
		}
		let sorting = capabilities.wasteSorting ?? 0;
		let burning = capabilities.wasteBurning ?? 0;
		if (sorting > 0 || burning > 0) {
			plants.push({
				building,
				district,
				burns: burning > 0,
				room: sorting + burning,
				capacity: sorting + burning,
				diverted: burning > 0 ? 1 - ASH_SHARE : (capabilities.wasteDiverted ?? 0),
				perTonne: capabilities.wastePerTonne ?? 0,
				site: null,
			});
		}
		let fill = capabilities.wasteFill ?? 0;
		let room = fill - (state?.filled[building.id] ?? 0);
		if (fill > 0 && room > 0) {
			sites.push({ building, district, room, perTonne: capabilities.wastePerTonne ?? 0 });
		}
	}
	return { depots, plants, sites };
}

/** One day's unloading so far: where loads went, what was sold, and what each owner pays. */
interface Unloading {
	state: WasteState;
	routes: WasteRoute[];
	collected: number;
	/** Tonnes that passed through a sorting plant. */
	sorted: number;
	/** Tonnes of materials each plant owner sold, by account. */
	sold: Map<string, number>;
	/** What each owner pays to run its landfills and dumps by the tonne, by account. */
	disposal: Map<string, number>;
	/** What each owner pays to run its sorting plants by the tonne, by account. */
	sorting: Map<string, number>;
	/** What each owner pays to run its incinerators by the tonne, by account. */
	burning: Map<string, number>;
	/** Tonnes each incinerator burned, by building id. */
	burned: Map<string, number>;
	/** Tonnes each landfill or dump took, by building id. */
	intake: Map<string, number>;
}

/** Adds `tonnes` at `perTonne` to what `owner` owes in `costs`. */
function charge(costs: Map<string, number>, owner: string, tonnes: number, perTonne: number) {
	if (perTonne > 0) costs.set(owner, (costs.get(owner) ?? 0) + tonnes * perTonne);
}

/** Buries `tonnes` at `site`, which has room for them. */
function bury(day: Unloading, site: Site, tonnes: number) {
	site.room -= tonnes;
	day.state.filled[site.building.id] = (day.state.filled[site.building.id] ?? 0) + tonnes;
	day.intake.set(site.building.id, (day.intake.get(site.building.id) ?? 0) + tonnes);
	charge(day.disposal, site.building.owner, tonnes, site.perTonne);
}

/**
 * Unloads up to `waiting` tonnes from `district` through `depot` at its nearest sorting plant
 * that can still sort and pass on its rejects, else its nearest incinerator that can still burn
 * and pass on its ash, else its nearest landfill or dump with room.
 * @returns the tonnes collected; 0 when every destination of the depot is full.
 */
function unload(day: Unloading, depot: Depot, district: number, waiting: number): number {
	let plant = depot.plants.find((each) => each.room > 1e-9 && (each.site?.room ?? 0) > 1e-9);
	if (plant !== undefined && plant.site !== null) {
		let rejected = 1 - plant.diverted;
		let siteLimit = rejected > 0 ? plant.site.room / rejected : Infinity;
		let tonnes = Math.min(waiting, depot.room, plant.room, siteLimit);
		depot.room -= tonnes;
		plant.room -= tonnes;
		day.collected += tonnes;
		let owner = plant.building.owner;
		if (plant.burns) {
			let id = plant.building.id;
			day.burned.set(id, (day.burned.get(id) ?? 0) + tonnes);
			charge(day.burning, owner, tonnes, plant.perTonne);
		} else {
			day.sorted += tonnes;
			day.sold.set(owner, (day.sold.get(owner) ?? 0) + tonnes * plant.diverted);
			charge(day.sorting, owner, tonnes, plant.perTonne);
		}
		bury(day, plant.site, tonnes * rejected);
		day.routes.push({
			district,
			depotDistrict: depot.district,
			destinationDistrict: plant.district,
			tonnes,
			onward: { district: plant.site.district, tonnes: tonnes * rejected },
		});
		return tonnes;
	}
	let site = depot.sites.find((each) => each.room > 1e-9);
	if (site === undefined) return 0;
	let tonnes = Math.min(waiting, depot.room, site.room);
	depot.room -= tonnes;
	day.collected += tonnes;
	bury(day, site, tonnes);
	day.routes.push({
		district,
		depotDistrict: depot.district,
		destinationDistrict: site.district,
		tonnes,
	});
	return tonnes;
}

/**
 * Collects one day's waste: trucks fill from the district–depot pairs nearest in travel time first
 * and unload at the nearest sorting plant with room, else the nearest landfill or dump; a plant
 * sells what it sorts out and sends the rest on to its own nearest site. The region takes what
 * the trucks leave while its agreement holds, and the rest waits as backlog.
 */
export function collectDay(world: World, state: WasteState, regionalService: boolean): WasteReport {
	let made = wasteByDistrict(world);
	let { depots, plants, sites } = facilities(world);
	let skims = depots.length > 0 ? travelSkims(world) : null;
	let minutes = (from: number, to: number) => skims?.minutes[from]?.[to] ?? Infinity;
	let byTime = <Item extends { district: number }>(items: Item[], from: number) =>
		items
			.filter((item) => Number.isFinite(minutes(from, item.district)))
			.sort((a, b) => minutes(from, a.district) - minutes(from, b.district));
	for (let plant of plants) plant.site = byTime(sites, plant.district)[0] ?? null;
	let sorting = plants.filter((plant) => plant.site !== null && !plant.burns);
	let burning = plants.filter((plant) => plant.site !== null && plant.burns);
	for (let depot of depots) {
		depot.plants = [...byTime(sorting, depot.district), ...byTime(burning, depot.district)];
		depot.sites = byTime(sites, depot.district);
	}
	let working = depots.filter((depot) => depot.plants.length > 0 || depot.sites.length > 0);
	let waiting = new Map<number, number>();
	for (let [district, tonnes] of made) waiting.set(district, tonnes);
	for (let [key, tonnes] of Object.entries(state.backlog)) {
		let district = Number(key);
		waiting.set(district, (waiting.get(district) ?? 0) + tonnes);
	}
	let pairs: { depot: Depot; district: number; minutes: number }[] = [];
	for (let district of waiting.keys()) {
		let reach: typeof pairs = [];
		for (let depot of working) {
			let each = minutes(depot.district, district);
			if (Number.isFinite(each)) reach.push({ depot, district, minutes: each });
		}
		reach.sort((a, b) => a.minutes - b.minutes);
		pairs.push(...reach.slice(0, DEPOTS_PER_DISTRICT));
	}
	pairs.sort(
		(a, b) =>
			a.minutes - b.minutes ||
			a.district - b.district ||
			working.indexOf(a.depot) - working.indexOf(b.depot),
	);
	let day: Unloading = {
		state,
		routes: [],
		collected: 0,
		sorted: 0,
		sold: new Map(),
		disposal: new Map(),
		sorting: new Map(),
		burning: new Map(),
		burned: new Map(),
		intake: new Map(),
	};
	for (let { depot, district } of pairs) {
		while ((waiting.get(district) ?? 0) > 1e-9 && depot.room > 1e-9) {
			let tonnes = unload(day, depot, district, waiting.get(district) ?? 0);
			if (tonnes <= 0) break;
			waiting.set(district, (waiting.get(district) ?? 0) - tonnes);
		}
	}
	for (let [account, cost] of day.disposal) {
		if (cost > 0) {
			world.transfer(account, world.data.city.external, Math.round(cost * 100), "waste-disposal");
		}
	}
	for (let [account, cost] of day.burning) {
		if (cost > 0) {
			world.transfer(account, world.data.city.external, Math.round(cost * 100), "waste-burning");
		}
	}
	for (let [account, cost] of day.sorting) {
		if (cost > 0) {
			world.transfer(account, world.data.city.external, Math.round(cost * 100), "waste-sorting");
		}
	}
	for (let [account, tonnes] of day.sold) {
		let amount = Math.round(tonnes * RECYCLED_MATERIAL_PRICE * 100);
		if (amount > 0) world.transfer(world.data.city.external, account, amount, "recycling-sales");
	}
	let { collected, intake, routes } = day;
	let total = [...made.values()].reduce((sum, tonnes) => sum + tonnes, 0);
	state.sorted = total > 0 ? Math.min(1, day.sorted / total) : 0;
	state.burned = Object.fromEntries([...day.burned].sort(([a], [b]) => compareIds(a, b)));
	let regional = 0;
	let backlog: Record<string, number> = {};
	let grace = world.data.time < state.graceUntil;
	for (let [district, tonnes] of [...waiting].sort((a, b) => a[0] - b[0])) {
		if (tonnes <= 1e-9) continue;
		if (regionalService) regional += tonnes;
		else if (!grace) backlog[String(district)] = tonnes;
	}
	state.backlog = backlog;
	soil(state, made);
	state.regional += regional;
	state.routes = routes;
	return report(world, state, {
		made,
		collected,
		regional,
		depots: working,
		plants,
		intake,
		regionalService,
	});
}

/** Days in a game year, which a site's daily intake multiplies into a year's. */
const YEAR_DAYS = 12 * DAYS_PER_MONTH;

/** The day's figures as `WasteReport`, worst districts first. */
function report(
	world: World,
	state: WasteState,
	day: {
		made: Map<number, number>;
		collected: number;
		regional: number;
		depots: Depot[];
		plants: Plant[];
		intake: Map<string, number>;
		regionalService: boolean;
	},
): WasteReport {
	let total = 0;
	for (let tonnes of day.made.values()) total += tonnes;
	let districts = Object.entries(state.backlog)
		.map(([key, tonnes]) => {
			let daily = day.made.get(Number(key)) ?? 0;
			return { district: Number(key), days: daily > 0 ? tonnes / daily : Infinity };
		})
		.sort((a, b) => b.days - a.days || a.district - b.district);
	let backlog = Object.values(state.backlog).reduce((sum, tonnes) => sum + tonnes, 0);
	let rates = wageRates(world);
	let monthly = (building: Building, tonnes: number) => {
		let cost = runningCost(world, building.type, rates);
		let perTonne = figuresOf(building, world.content).capabilities.wastePerTonne ?? 0;
		let fixed = cost === null ? 0 : cost.upkeep + cost.wages;
		return toCentavos(fixed + tonnes * DAYS_PER_MONTH * perTonne);
	};
	let sites: SiteReport[] = [];
	for (let building of world.buildings()) {
		let fill = figuresOf(building, world.content).capabilities.wasteFill ?? 0;
		if (fill <= 0) continue;
		let filled = state.filled[building.id] ?? 0;
		let daily = day.intake.get(building.id) ?? 0;
		let yearsLeft = daily > 0 ? Math.max(0, fill - filled) / (daily * YEAR_DAYS) : null;
		sites.push({
			building: building.id,
			type: building.type,
			fill: Math.min(1, filled / fill),
			yearsLeft,
			received: daily,
			monthly: monthly(building, daily),
		});
	}
	return {
		made: total,
		collected: day.collected,
		regional: day.regional,
		backlog,
		districts,
		depots: day.depots.map((depot) => ({
			building: depot.building.id,
			use: depot.capacity > 0 ? 1 - depot.room / depot.capacity : 0,
		})),
		sites,
		plants: day.plants.map((plant) => plantReport(world, plant, monthly)),
		sorted: state.sorted ?? 0,
		burned: Object.values(state.burned ?? {}).reduce((sum, tonnes) => sum + tonnes, 0),
		capacity: day.depots.reduce((sum, depot) => sum + depot.capacity, 0),
		quote: wasteQuote(world, total),
		regionalService: day.regionalService,
		dirt: state.dirt ?? {},
		dirtShare: dirtShare(world, state),
	};
}

/** One plant's last day as `PlantReport`, priced with `monthly`. */
function plantReport(
	world: World,
	plant: Plant,
	monthly: (building: Building, tonnes: number) => number,
): PlantReport {
	let received = plant.capacity - plant.room;
	let use = plant.capacity > 0 ? received / plant.capacity : 0;
	let base = {
		building: plant.building.id,
		use,
		received,
		capacity: plant.capacity,
		monthly: monthly(plant.building, received),
		diverted: received * plant.diverted,
	};
	if (!plant.burns) {
		let sales = received * plant.diverted * RECYCLED_MATERIAL_PRICE * DAYS_PER_MONTH;
		return { ...base, earned: toCentavos(sales) };
	}
	let capabilities = figuresOf(plant.building, world.content).capabilities;
	let feed = wasteFeed(world, plant.building, capabilities);
	return {
		...base,
		smoke: { pm25: (capabilities.pm25 ?? 0) * feed, nox: (capabilities.nox ?? 0) * feed },
		electricity: (capabilities.electricityProduction ?? 0) * feed,
	};
}

/** Each world's last truck list, kept while its passes stay the same. */
const TRIPS = new WeakMap<World, { key: string; trips: HeavyTrip[] }>();

/**
 * Truck passes a day between districts on the last day's routes: from each depot to the districts
 * it served, on to its site and back, in whole passes summed per pair and ordered by district.
 * The same list object returns while the passes are unchanged, so routing it can be cached on it.
 */
export function wasteTruckTrips(world: World): HeavyTrip[] {
	let loads = new Map<string, HeavyTrip>();
	let add = (from: number, to: number, perDay: number) => {
		if (from === to || perDay <= 0) return;
		let key = `${from}:${to}`;
		let trip = loads.get(key) ?? { from, to, perDay: 0 };
		trip.perDay += perDay;
		loads.set(key, trip);
	};
	for (let route of world.data.waste?.routes ?? []) {
		let trucks = route.tonnes / TRUCK_PAYLOAD;
		add(route.depotDistrict, route.district, trucks);
		add(route.district, route.destinationDistrict, trucks);
		add(route.destinationDistrict, route.depotDistrict, trucks);
		if (route.onward !== undefined) {
			let onward = route.onward.tonnes / TRUCK_PAYLOAD;
			add(route.destinationDistrict, route.onward.district, onward);
			add(route.onward.district, route.destinationDistrict, onward);
		}
	}
	let trips = [...loads.values()]
		.map((trip) => ({ ...trip, perDay: Math.ceil(trip.perDay - 1e-9) }))
		.sort((a, b) => a.from - b.from || a.to - b.to);
	let key = trips.map((trip) => `${trip.from}:${trip.to}:${trip.perDay}`).join(",");
	let cached = TRIPS.get(world);
	if (cached !== undefined && cached.key === key) return cached.trips;
	TRIPS.set(world, { key, trips });
	return trips;
}
