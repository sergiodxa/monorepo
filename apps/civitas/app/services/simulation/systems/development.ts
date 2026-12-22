/**
 * Private development. Each day the system turns the city's conditions into demand for homes,
 * shops and industry, and developers lease zoned land from the nation where a road reaches the
 * region and the networks have room for the new load, then build on it from their own funds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import { iife } from "@sdxc/iife";
import { isFailure } from "@sdxc/result";

import type { BuildingType, Zone, ZoneName } from "../catalog";
import type { ConstructionAnswer } from "../construction";
import type {
	DevelopmentReport,
	Load,
	LotBlock,
	LotSurvey,
	TallerBlock,
	TallerSurvey,
} from "../diagnostics";
import type { Rect } from "../geometry";
import type { CommuteCost } from "../land-prices";
import type { LeaseUse } from "../leases";
import type { System, SystemContext } from "../system";
import type { Building, Stats } from "../types";
import type { World } from "../world";

import { appraise, monthlyRate } from "../appraisal";
import { DAY, MONTH } from "../calendar";
import { requiredTier, tierAllows, typesForZone, ZONE } from "../catalog";
import { rectsOverlap, rectTiles, tileKey } from "../geometry";
import { RETAIL_JOBS_PER_RESIDENT } from "../indicators";
import { LAND_DISCOUNT_RATE } from "../land";
import { commutingCosts, commutingPremiums } from "../land-prices";
import { leasePolicyOf, leaseTerm } from "../leases";
import { toCentavos } from "../money";
import { capabilitiesOf, constructionFigures } from "../technology";
import { carCostPerKm } from "../vehicle-costs";
import { districtOf, travelSkims } from "../zones";

/** Each zone code's name, as reports and commands write it. */
const ZONE_NAMES = Object.fromEntries(
	Object.entries(ZONE).map(([name, code]) => [code, name]),
) as Record<Zone, ZoneName>;

/** Starts a market gets each day however small its demand, so a young town still grows. */
const MIN_DAILY_STARTS = 2;

/**
 * The share of a market's unmet demand developers start building in one day. Demand grows with
 * the city, so a larger city starts more buildings a day, up to what its free land holds.
 */
const DAILY_DEMAND_SHARE = 0.25;

/**
 * Which market each zone builds for, in the order developers act. Mixed use answers the demand
 * for homes, which it shares with residential zones; its shops open as spending reaches them.
 */
const PLANS: ReadonlyArray<{ zone: Zone; market: "housing" | "retail" | "industry" }> = [
	{ zone: ZONE.residential, market: "housing" },
	{ zone: ZONE.commercial, market: "retail" },
	{ zone: ZONE.industrial, market: "industry" },
	{ zone: ZONE.mixed, market: "housing" },
];

/** The lease use each zone's land is let for. */
const USE_FOR_ZONE: Readonly<Record<Zone, LeaseUse | null>> = {
	[ZONE.none]: null,
	[ZONE.residential]: "residential",
	[ZONE.commercial]: "commercial",
	[ZONE.industrial]: "industrial",
	[ZONE.mixed]: "mixed",
};

/** The profit over cost a developer keeps, which the land premium leaves it. */
const DEVELOPER_MARGIN = 0.15;

/** Commuting trips a household makes a month: two a working day. */
const TRIPS_PER_MONTH = 44;

/** Minutes a full-time job takes a month, which turns the wage into a value of time. */
const WORK_MINUTES_PER_MONTH = 22 * 8 * 60;

/** The share of the wage a minute's commute costs a household, as travel studies value it. */
const VALUE_OF_TIME_SHARE = 0.5;

/** The share of homes a developer expects to stand empty at any time. */
const EXPECTED_VACANCY = 0.05;

/** Load the region's networks have left for new buildings, in kW and m³ a day. */
interface Headroom {
	electricity: number;
	water: number;
}

/** Runs daily, after the census, so demand reads today's homes and jobs. */
export const development: System = {
	name: "development",
	interval: DAY,
	owns: ["stats.demand"],
	phases: {
		respond(ctx) {
			let { world } = ctx;
			let builder = builderFor(ctx);
			let demand = measureDemand(world);
			world.data.stats.demand = { ...demand };
			let regional = world.regionalComponent();
			let load = regional === null ? null : measureLoad(world, regional);
			let headroom = {
				electricity: load === null ? 0 : load.electricity.available - load.electricity.committed,
				water: load === null ? 0 : load.water.available - load.water.committed,
			};
			let random = world.random("development");

			let remaining = {
				housing: demand.residential,
				retail: demand.commercial,
				industry: demand.industrial,
			};
			let reports: DevelopmentReport[] = [];
			for (let plan of PLANS) {
				let seen = remaining[plan.market];
				let started: Record<string, number> = {};
				let sites: SiteCache = new Map();
				let budget = seen * DAILY_DEMAND_SHARE;
				for (
					let start = 0, capacity = 0;
					regional !== null &&
					(start < MIN_DAILY_STARTS || capacity < budget) &&
					remaining[plan.market] > 0;
					start++
				) {
					let built = develop(
						world,
						builder,
						plan.zone,
						remaining[plan.market],
						headroom,
						regional,
						random,
						sites,
					);
					let gain = built === null ? 0 : capacityOf(built);
					if (built === null) {
						let rebuilt = redevelop(
							world,
							builder,
							plan.zone,
							remaining[plan.market],
							headroom,
							random,
						);
						if (rebuilt === null) break;
						built = rebuilt.type;
						gain = rebuilt.gain;
					}
					started[built.id] = (started[built.id] ?? 0) + 1;
					remaining[plan.market] -= gain;
					capacity += gain;
				}
				let idle = Object.keys(started).length === 0;
				let survey = idle
					? surveyLots(world, builder, plan.zone, seen, headroom, regional, load)
					: null;
				let taller = tallerSurvey(
					world,
					builder,
					plan.zone,
					remaining[plan.market],
					headroom,
					regional,
					started,
				);
				reports.push({
					zone: ZONE_NAMES[plan.zone],
					market: plan.market,
					demand: seen,
					started,
					survey,
					...(taller === null ? {} : { taller }),
				});
			}
			world.report("development", reports);
		},
	},
};

/**
 * What the market would absorb, net of what is already built or under construction: homes for
 * people who have jobs to come to, shops for the spending residents bring, and industry for
 * the external market's orders while workers, resident or commuting in from the region, are
 * available to staff it.
 */
export function measureDemand(world: World): Stats["demand"] {
	let stats = world.data.stats;
	let pending = { housing: 0, retail: 0, industry: 0, jobs: 0 };
	let built = { retail: 0, industry: 0 };
	for (let building of world.buildings()) {
		let type = world.content.buildings[building.type];
		if (type === undefined) continue;
		let capabilities = capabilitiesOf(building, world.content);
		let jobs = capabilities.jobs ?? 0;
		let retail = type.category === "commercial" || type.category === "mixed" ? jobs : 0;
		let industry = type.category === "industrial" ? jobs : 0;
		if (building.status === "construction") {
			pending.housing += capabilities.housing ?? 0;
			pending.retail += retail;
			pending.industry += industry;
			pending.jobs += jobs;
		} else {
			built.retail += retail;
			built.industry += industry;
		}
	}
	let config = world.data.config.connections;
	let vacantHomes = stats.housingCapacity - stats.population;
	let openJobs = stats.jobs - stats.employed + (config.regionalJobs - stats.commuters);
	let regionalLabor = config.regionalLabor - stats.inboundCommuters;
	let laborPool = stats.unemployed + stats.commuters + regionalLabor - pending.jobs;
	return {
		residential: Math.floor(openJobs * 1.5 - vacantHomes - pending.housing),
		commercial: Math.floor(
			stats.population * RETAIL_JOBS_PER_RESIDENT - built.retail - pending.retail,
		),
		industrial: Math.min(config.industrialMarket - built.industry - pending.industry, laborPool),
	};
}

/**
 * The regional network's supply, imports and operating production, against the full demand of
 * every building on it, operating or under construction, so developers never commit more load
 * than exists.
 */
function measureLoad(world: World, regional: number): { electricity: Load; water: Load } {
	let connections = world.data.config.connections;
	let electricity = { committed: 0, available: connections.electricityImport };
	let water = { committed: 0, available: connections.waterImport };
	for (let building of world.buildings()) {
		if (building.network !== regional) continue;
		let capabilities = capabilitiesOf(building, world.content);
		if (building.status === "operating") {
			electricity.available += capabilities.electricityProduction ?? 0;
			water.available += capabilities.waterProduction ?? 0;
		}
		electricity.committed += capabilities.electricityDemand ?? 0;
		water.committed += capabilities.waterDemand ?? 0;
	}
	return { electricity, water };
}

/**
 * Why a zone's lots stand empty: its land cut row by row into lots for its smallest type, each
 * free lot counted under the first reason that keeps a developer off it. Null for a zone no type
 * builds on. It reads the world only, so surveying leaves development unchanged.
 */
function surveyLots(
	world: World,
	builder: Builder,
	zone: Zone,
	demand: number,
	headroom: Headroom,
	regional: number | null,
	load: { electricity: Load; water: Load } | null,
): LotSurvey | null {
	let type = smallestType(world, zone);
	if (type === null) return null;
	let size = capacityOf(type);
	let electricity = type.capabilities.electricityDemand ?? 0;
	let water = type.capabilities.waterDemand ?? 0;
	let balance = world.balance(world.data.city.businesses);
	let cost = outlay(world, type);
	let common = firstBlock([
		["no-demand", demand < size / 2],
		["electricity", electricity > headroom.electricity],
		["water", water > headroom.water],
		["funds", balance < cost],
	]);
	let empty = { committed: 0, available: 0 };
	let survey: LotSurvey = {
		lots: 0,
		blocked: {},
		open: 0,
		type: type.id,
		electricity: { ...(load?.electricity ?? empty), needed: electricity },
		water: { ...(load?.water ?? empty), needed: water },
		funds: { balance, cost },
	};
	let lots = lotGeometry(world, builder, zone, type, regional);
	survey.lots = lots.lots;
	if (lots.noRoad > 0) survey.blocked["no-road"] = lots.noRoad;
	if (lots.site > 0) survey.blocked.site = lots.site;
	let rest = lots.lots - lots.noRoad - lots.site;
	if (common === null) survey.open = rest;
	else if (rest > 0) survey.blocked[common] = rest;
	return survey;
}

/** A zone's lots for one type, counted by what the ground and roads alone allow. */
interface LotGeometry {
	revision: number;
	regional: number | null;
	lots: number;
	noRoad: number;
	site: number;
}

/**
 * The last geometry measured per world and zone. Lots change only when a tile or a building
 * does, which bumps the world's revision, so a built-out city reuses its survey day after day.
 */
const LOT_GEOMETRY = new WeakMap<World, Map<Zone, LotGeometry>>();

/**
 * Cuts `zone` row by row into non-overlapping lots for `type` that are free of buildings and
 * roads, and counts those without a road to the region and those the site rules refuse.
 */
function lotGeometry(
	world: World,
	builder: Builder,
	zone: Zone,
	type: BuildingType,
	regional: number | null,
) {
	let cache = LOT_GEOMETRY.get(world) ?? new Map<Zone, LotGeometry>();
	LOT_GEOMETRY.set(world, cache);
	let cached = cache.get(zone);
	if (cached?.revision === world.revision && cached.regional === regional) return cached;
	let geometry: LotGeometry = { revision: world.revision, regional, lots: 0, noRoad: 0, site: 0 };
	let taken = new Set<string>();
	let network = world.network();
	for (let rect of zonedLots(world, zone, type)) {
		let tiles = [...rectTiles(rect)].map(tileKey);
		if (tiles.some((key) => taken.has(key))) continue;
		let site = builder.check(rect, type);
		if (isFailure(site) && site.error.code === "occupied") continue;
		for (let key of tiles) taken.add(key);
		geometry.lots += 1;
		if (regional === null || network.accessOf(rect) !== regional) geometry.noRoad += 1;
		else if (isFailure(site)) geometry.site += 1;
	}
	cache.set(zone, geometry);
	return geometry;
}

/** The first reason whose condition holds, in the order given, or null when none does. */
function firstBlock(checks: ReadonlyArray<[LotBlock, boolean]>): LotBlock | null {
	return checks.find(([, holds]) => holds)?.[0] ?? null;
}

/** The zone's type that answers the least demand, the first a developer could raise. */
function smallestType(world: World, zone: Zone): BuildingType | null {
	let smallest: BuildingType | null = null;
	for (let type of typesForZone(zone, world.content.buildings)) {
		if (smallest === null || capacityOf(type) < capacityOf(smallest)) smallest = type;
	}
	return smallest;
}

/**
 * Every footprint for `type` wholly inside `zone`, in row order.
 * @yields Each footprint, overlapping ones included.
 */
function* zonedLots(world: World, zone: Zone, type: BuildingType): Generator<Rect> {
	let { zoning } = world.layers;
	for (let y = 0; y + type.height <= zoning.height; y++) {
		for (let x = 0; x + type.width <= zoning.width; x++) {
			if (zoning.get({ x, y }) !== zone) continue;
			let rect = { x, y, width: type.width, height: type.height };
			if (wholly(world, rect, zone, type)) yield rect;
		}
	}
}

/**
 * Raises one building for `demand` on `zone`, or returns null when no type fits the demand, no
 * site qualifies or the developers cannot pay. The site is drawn at random among the valid
 * ones, which are listed in row order, so the same seed picks the same site.
 */
function develop(
	world: World,
	builder: Builder,
	zone: Zone,
	demand: number,
	headroom: Headroom,
	regional: number,
	random: Random,
	cache: SiteCache,
): BuildingType | null {
	let tiers = world.content.densities;
	let highest = highestTiers(world).get(zone) ?? 0;
	let types = typesForZone(zone, world.content.buildings).filter(
		(type) => fits(type, headroom) && requiredTier(tiers, type.floors ?? 1) <= highest,
	);
	let smallest = types.reduce((min, type) => Math.min(min, capacityOf(type)), Infinity);
	let eligible = types.filter((type) => capacityOf(type) <= Math.max(demand, smallest));
	if (eligible.length === 0 || demand < smallest / 2) return null;
	let { businesses } = world.data.city;
	for (let tier = highest; tier >= 0; tier--) {
		let group = eligible.filter((type) => requiredTier(tiers, type.floors ?? 1) === tier);
		if (group.length === 0) continue;
		let type = random.pick(group);
		let placed = placeType(world, builder, zone, type, regional, random, businesses, cache);
		if (placed) {
			headroom.electricity -= type.capabilities.electricityDemand ?? 0;
			headroom.water -= type.capabilities.waterDemand ?? 0;
			return type;
		}
	}
	return null;
}

/**
 * Starts `type` on a random site that pays for it, when the developers can fund it; whether it
 * started. A tier's type that cannot start leaves development to try the tier below.
 */
function placeType(
	world: World,
	builder: Builder,
	zone: Zone,
	type: BuildingType,
	regional: number,
	random: Random,
	businesses: string,
	cache: SiteCache,
): boolean {
	if (world.balance(businesses) < outlay(world, type)) return false;
	let found = cache.get(type.id);
	if (found === undefined) {
		found = paying(world, findSites(world, builder, zone, type, regional), type);
		cache.set(type.id, found);
	}
	if (found.length === 0) return false;
	let site = random.pick(found);
	if (isFailure(builder.place(type, site, businesses))) return false;
	for (let [id, rects] of cache) {
		cache.set(
			id,
			rects.filter((rect) => !rectsOverlap(rect, site)),
		);
	}
	let use = USE_FOR_ZONE[zone];
	if (use !== null)
		builder.lease(site, use, businesses, landPremium(world, type, locationRent(world, site)));
	return true;
}

/**
 * Where a zone has no free lot left, replaces one of the developers' standing buildings with a
 * taller type its tier allows on the same footprint, holding at least twice as much, that the
 * market can fill, the networks can serve, the land pays for and the developers can fund.
 * Zones at the lowest tier skip the search, so a city that never raised its density pays nothing.
 */
function redevelop(
	world: World,
	builder: Builder,
	zone: Zone,
	demand: number,
	headroom: Headroom,
	random: Random,
): { type: BuildingType; gain: number } | null {
	if ((highestTiers(world).get(zone) ?? 0) === 0 || demand <= 0) return null;
	let tiers = world.content.densities;
	let { businesses } = world.data.city;
	let premiums: number[] | null = null;
	let options: Array<{ building: Building; type: BuildingType; gain: number }> = [];
	for (let building of world.buildings()) {
		if (building.owner !== businesses || building.status !== "operating") continue;
		let old = world.content.buildings[building.type];
		if (old === undefined || old.developer !== "zone" || !(old.zones ?? []).includes(zone))
			continue;
		let tier = lowestTierUnder(world, building);
		for (let type of typesForZone(zone, world.content.buildings)) {
			if (type.width !== building.width || type.height !== building.height) continue;
			let required = requiredTier(tiers, type.floors ?? 1);
			if (required < 0 || required > tier) continue;
			let gain = capacityOf(type) - capacityOf(old);
			if (gain < capacityOf(old) || demand < gain / 2) continue;
			let power =
				(type.capabilities.electricityDemand ?? 0) - (old.capabilities.electricityDemand ?? 0);
			let water = (type.capabilities.waterDemand ?? 0) - (old.capabilities.waterDemand ?? 0);
			if (power > headroom.electricity || water > headroom.water) continue;
			let needed = tiers[required]?.minLocationRent ?? 0;
			if (needed > 0) {
				premiums ??= districtPremiums(world);
				if ((premiums[districtOf(world, building)] ?? 0) < needed) continue;
			}
			if (world.balance(businesses) < outlay(world, type)) continue;
			options.push({ building, type, gain });
		}
	}
	if (options.length === 0) return null;
	let choice = random.pick(options);
	let { building, type, gain } = choice;
	let old = world.content.buildings[building.type];
	if (isFailure(builder.redevelop(building.id, type))) return null;
	headroom.electricity -=
		(type.capabilities.electricityDemand ?? 0) - (old?.capabilities.electricityDemand ?? 0);
	headroom.water -= (type.capabilities.waterDemand ?? 0) - (old?.capabilities.waterDemand ?? 0);
	return { type, gain };
}

/** The lowest density tier on any tile under `rect`, which caps what may replace what stands there. */
function lowestTierUnder(world: World, rect: Rect): number {
	let lowest = Infinity;
	for (let tile of rectTiles(rect)) lowest = Math.min(lowest, world.layers.density.get(tile));
	return Number.isFinite(lowest) ? lowest : 0;
}

/**
 * What kept the zone's tallest allowed type from starting today, checked in the order a
 * developer weighs it; null when the zone's land allows nothing above the lowest tier, or a type
 * above it started. Runs only on such days, so a city of low zones pays nothing for it.
 */
function tallerSurvey(
	world: World,
	builder: Builder,
	zone: Zone,
	demand: number,
	headroom: Headroom,
	regional: number | null,
	started: Record<string, number>,
): TallerSurvey | null {
	let tiers = world.content.densities;
	let highest = highestTiers(world).get(zone) ?? 0;
	if (highest === 0) return null;
	let tall = typesForZone(zone, world.content.buildings).filter((type) => {
		let tier = requiredTier(tiers, type.floors ?? 1);
		return tier > 0 && tier <= highest;
	});
	if (tall.length === 0 || tall.some((type) => (started[type.id] ?? 0) > 0)) return null;
	let type = tall.reduce((best, each) => ((each.floors ?? 1) > (best.floors ?? 1) ? each : best));
	let block = iife((): TallerBlock => {
		if (regional === null) return "lot";
		if (capacityOf(type) > demand) return "demand";
		if ((type.capabilities.electricityDemand ?? 0) > headroom.electricity) return "electricity";
		if ((type.capabilities.waterDemand ?? 0) > headroom.water) return "water";
		if (world.balance(world.data.city.businesses) < outlay(world, type)) return "funds";
		let { sites, soft } = surveySites(world, builder, zone, type, regional);
		if (sites.length === 0) return soft > 0 ? "soil" : "lot";
		return paying(world, sites, type).length === 0 ? "land-value" : "lot";
	});
	return { type: type.id, floors: type.floors ?? 1, block };
}

/** The sites `type` could stand on, and how many more the ground under them was too soft for. */
function surveySites(
	world: World,
	builder: Builder,
	zone: Zone,
	type: BuildingType,
	regional: number,
): { sites: Rect[]; soft: number } {
	let sites: Rect[] = [];
	let soft = 0;
	let { zoning } = world.layers;
	let network = world.network();
	for (let y = 0; y + type.height <= zoning.height; y++) {
		for (let x = 0; x + type.width <= zoning.width; x++) {
			if (zoning.get({ x, y }) !== zone) continue;
			let rect = { x, y, width: type.width, height: type.height };
			if (!wholly(world, rect, zone, type)) continue;
			if (network.accessOf(rect) !== regional) continue;
			let answer = builder.check(rect, type);
			if (isFailure(answer)) {
				if (answer.error.code === "soft-ground") soft += 1;
				continue;
			}
			sites.push(rect);
		}
	}
	return { sites, soft };
}

/** Every footprint for `type` wholly inside `zone`, buildable, and beside the regional road. */
function findSites(
	world: World,
	builder: Builder,
	zone: Zone,
	type: BuildingType,
	regional: number,
): Rect[] {
	return surveySites(world, builder, zone, type, regional).sites;
}

/**
 * The sites found today for each type id, so a day of many starts scans the map once per type.
 * Placing a building only takes land, so dropping the sites it overlaps keeps the rest valid.
 */
type SiteCache = Map<string, Rect[]>;

/** The construction requests development makes during one tick. */
interface Builder {
	/** Whether `rect` could hold `type`, or why not. */
	check(rect: Rect, type: BuildingType): ConstructionAnswer;
	/** Pays for and starts `type` on `rect` from `account`. */
	place(type: BuildingType, rect: Rect, account: string): ConstructionAnswer;
	/** Replaces the standing building `id` with a new one of `type` on its footprint. */
	redevelop(id: string, type: BuildingType): ConstructionAnswer;
	/** Leases `rect` to `account` for `use` at `premium` centavos. */
	lease(rect: Rect, use: LeaseUse, account: string, premium: number): void;
}

/** Routes development's site checks and placements to the construction owner. */
function builderFor(ctx: SystemContext): Builder {
	return {
		check(rect, type) {
			return ctx.request("construction", { kind: "check-site", footprint: rect, site: type.site });
		},
		place(type, rect, account) {
			return ctx.request("construction", {
				kind: "place-building",
				type: type.id,
				footprint: rect,
				actor: account,
			});
		},
		redevelop(id, type) {
			return ctx.request("construction", { kind: "redevelop", building: id, type: type.id });
		},
		lease(rect, use, account, premium) {
			ctx.request("land", { kind: "lease-site", footprint: rect, use, holder: account, premium });
		},
	};
}

/**
 * Whether every tile of `rect` is zoned `zone` at a density tier that allows `type`'s floors.
 * Tiers rise in order, so a type the lowest tier allows needs no tier read at all.
 */
function wholly(world: World, rect: Rect, zone: Zone, type: BuildingType): boolean {
	let { zoning, density } = world.layers;
	let tiers = world.content.densities;
	let floors = type.floors ?? 1;
	let anyTier = tierAllows(tiers[0], floors);
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		for (let x = rect.x; x < rect.x + rect.width; x++) {
			if (zoning.get({ x, y }) !== zone) return false;
			if (!anyTier && !tierAllows(tiers[density.get({ x, y })], floors)) return false;
		}
	}
	return true;
}

/** The highest density tier on any tile of each zone, as of the last change to the plan. */
const PLAN_TIERS = new WeakMap<World, { revision: number; highest: Map<Zone, number> }>();

/**
 * The highest density tier any tile of each zone stands at. The plan changes only when a tile
 * is zoned or its tier set, so a day with no such change reuses the last scan.
 */
function highestTiers(world: World): Map<Zone, number> {
	let cached = PLAN_TIERS.get(world);
	if (cached?.revision === world.planRevision) return cached.highest;
	let { zoning, density } = world.layers;
	let highest = new Map<Zone, number>();
	for (let y = 0; y < zoning.height; y++) {
		for (let x = 0; x < zoning.width; x++) {
			let zone = zoning.get({ x, y }) as Zone;
			if (zone === ZONE.none) continue;
			let tier = density.get({ x, y });
			if (tier > (highest.get(zone) ?? -1)) highest.set(zone, tier);
		}
	}
	PLAN_TIERS.set(world, { revision: world.planRevision, highest });
	return highest;
}

/**
 * The sites among `sites` where `type` pays off: those whose location commands at least the
 * rent premium its density tier asks, the land value tall buildings need. A type the lowest
 * tiers allow pays off anywhere.
 */
function paying(world: World, sites: Rect[], type: BuildingType): Rect[] {
	let tiers = world.content.densities;
	let needed = tiers[requiredTier(tiers, type.floors ?? 1)]?.minLocationRent ?? 0;
	if (needed <= 0 || sites.length === 0) return sites;
	let premiums = districtPremiums(world);
	return sites.filter((site) => (premiums[districtOf(world, site)] ?? 0) >= needed);
}

/** Whether the networks have room for the type's full load. */
function fits(type: BuildingType, headroom: Headroom): boolean {
	return (
		(type.capabilities.electricityDemand ?? 0) <= headroom.electricity &&
		(type.capabilities.waterDemand ?? 0) <= headroom.water
	);
}

/** What a type adds to the market it answers: homes for housing, otherwise jobs. */
function capacityOf(type: BuildingType): number {
	return type.capabilities.housing ?? type.capabilities.jobs ?? 0;
}

/**
 * What a developer must hold to start `type`: its construction cost, plus the land premium when
 * the game asks premiums up front. In centavos.
 */
function outlay(world: World, type: BuildingType): number {
	let construction = constructionFigures(type, world.data.config.settings, world.data.time);
	let cost = toCentavos(construction?.figures.constructionCost ?? type.constructionCost);
	if (world.data.config.settings.premiumPayment !== "upfront") return cost;
	return cost + landPremium(world, type, 0);
}

/**
 * The premium the nation asks for a site for `type`, in centavos: the game's reserve share of
 * the residual land value the type's rents support, so a developer keeps its margin and the
 * land's surplus goes to the nation. A type with no homes pays the per-tile value of the
 * cheapest home its zone's land could hold instead.
 */
function landPremium(world: World, type: BuildingType, location: number): number {
	let settings = world.data.config.settings;
	let value = residualValue(world, type, location);
	if ((capabilitiesOf({ type: type.id }, world.content).dwellings ?? 0) === 0) {
		let homes = Object.values(world.content.buildings).filter(
			(home) => home.developer === "zone" && home.category === "residential",
		);
		let perTile = Math.min(
			...homes.map((home) => residualValue(world, home, location) / (home.width * home.height)),
		);
		value = Number.isFinite(perTile) ? perTile * type.width * type.height : 0;
	}
	return toCentavos(Math.max(0, value) * settings.reservePrice);
}

/**
 * The most a developer could pay for land for `type` and still keep its margin, in units, with
 * each home renting for `location` more a month for where it stands.
 */
function residualValue(world: World, type: BuildingType, location: number): number {
	let settings = world.data.config.settings;
	let construction = constructionFigures(type, settings, world.data.time);
	if (construction === null) return 0;
	let capabilities = construction.figures.capabilities;
	let area = capabilities.dwellingArea ?? 0;
	let rent = world.data.config.prices.rentPerSquareMeter + (area > 0 ? location / area : 0);
	let policy = leasePolicyOf(settings);
	let use: LeaseUse = type.category === "mixed" ? "mixed" : "residential";
	return appraise({
		rentableArea: (capabilities.dwellings ?? 0) * (capabilities.dwellingArea ?? 0),
		rentPerSquareMeter: rent,
		vacancy: EXPECTED_VACANCY,
		efficiency: 1,
		monthlyCosts: construction.figures.monthlyUpkeep,
		groundRent: 0,
		leaseMonths: leaseTerm(policy, use) / MONTH,
		monthlyDiscountRate: monthlyRate(LAND_DISCOUNT_RATE),
		constructionCost: construction.figures.constructionCost,
		earthworks: 0,
		constructionMonths: type.constructionDays / (MONTH / DAY),
		margin: DEVELOPER_MARGIN,
	}).bid;
}

/**
 * The monthly rent a home at `site` commands over one in the occupied district with the costliest
 * commute to the city's jobs: what its household saves in running costs and in time at last
 * week's peak-hour traffic; none for a district no road joins to the jobs.
 */
function locationRent(world: World, site: Rect): number {
	return districtPremiums(world)[districtOf(world, site)] ?? 0;
}

/**
 * The monthly rent premium a home in each district commands over one in the occupied district
 * with the costliest commute to the city's jobs, at last week's peak-hour traffic.
 */
function districtPremiums(world: World): number[] {
	let skims = travelSkims(world);
	let count = skims.km.length;
	let jobs = Array.from({ length: count }, () => 0);
	let occupied = Array.from({ length: count }, () => false);
	for (let building of world.buildings()) {
		let district = districtOf(world, building);
		jobs[district] = (jobs[district] ?? 0) + building.workers;
		if (building.residents > 0) occupied[district] = true;
	}
	let commute: CommuteCost = {
		costPerKm: carCostPerKm(world),
		valuePerMinute: (world.data.config.prices.wage / WORK_MINUTES_PER_MONTH) * VALUE_OF_TIME_SHARE,
		tripsPerMonth: TRIPS_PER_MONTH,
	};
	return commutingPremiums(commutingCosts(skims, jobs, commute), occupied);
}
