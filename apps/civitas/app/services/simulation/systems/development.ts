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
import type { LeaseUse } from "../leases";
import type { System, SystemContext } from "../system";
import type { Building, Stats } from "../types";
import type { UtilityNetwork } from "../utility-networks";
import type { World } from "../world";

import { appraise, monthlyRate } from "../appraisal";
import { DAY, MONTH } from "../calendar";
import { requiredTier, ROAD, TERRAIN, tierAllows, typesForZone, ZONE } from "../catalog";
import { cityComponents } from "../connections";
import { borrowFor, canFund, repayUnspent } from "../developer-credit";
import { rectsOverlap, rectTiles } from "../geometry";
import { compareIds } from "../graph";
import { connectionsOf } from "../growth";
import { RETAIL_JOBS_PER_RESIDENT } from "../indicators";
import { LAND_DISCOUNT_RATE } from "../land";
import { locationRent } from "../land-value";
import { leasePolicyOf, leaseTerm } from "../leases";
import { inlandCoast } from "../limits";
import {
	applyClaims,
	claimYards,
	encodeYard,
	rectIndexes,
	yardIndexes,
	yardReach,
	yardRects,
} from "../lots";
import { toCentavos } from "../money";
import { neighbourhoodAt } from "../neighbourhoods";
import { mayNeedSewer, needsSewer } from "../sewerage";
import { capabilitiesOf, constructionFigures } from "../technology";
import { networkOn } from "../utility-networks";
import { UTILITY_NETWORKS } from "../utility-networks";
import { wageLevel } from "../wage-level";
import { firmWaterShare } from "../water-sources";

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
export const DAILY_DEMAND_SHARE = 0.25;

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
				let unsewered: SewerTally = new Map();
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
						unsewered,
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
				let sewer = sewerWanted(world, unsewered, started);
				reports.push({
					zone: ZONE_NAMES[plan.zone],
					market: plan.market,
					demand: seen,
					started,
					survey,
					...(taller === null ? {} : { taller }),
					...(sewer === null ? {} : { sewer }),
				});
			}
			world.report("development", reports);
			world.report("waterPlan", load === null ? null : { ...load.water });
			world.report("coast", inlandCoast(world));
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
	let config = connectionsOf(world);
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
 * The regional network's supply, imports and operating production, water counted at what its
 * sources yield through a dry month, against the full demand of every building on it, operating
 * or under construction, so developers never commit more load than exists. A source counts when
 * it feeds the city's lines of its utility, however it is reached by road.
 */
function measureLoad(world: World, regional: number): { electricity: Load; water: Load } {
	let connections = world.data.config.connections;
	let electricity = { committed: 0, available: connections.electricityImport };
	let water = { committed: 0, available: connections.waterImport };
	let firm = firmWaterShare(world);
	let feeds = {
		electricity: feedsCity(world, "electricity", regional),
		water: feedsCity(world, "water", regional),
	};
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		if (building.status === "operating") {
			let power = capabilities.electricityProduction ?? 0;
			let pumped = capabilities.waterProduction ?? 0;
			if (power > 0 && feeds.electricity(building)) electricity.available += power;
			if (pumped > 0 && feeds.water(building)) water.available += pumped * firm(building);
		}
		if (building.network !== regional) continue;
		electricity.committed += capabilities.electricityDemand ?? 0;
		water.committed += capabilities.waterDemand ?? 0;
	}
	return { electricity, water };
}

/**
 * Whether a source on `network` feeds the city: its lines join the region's supply or run along
 * the city's streets. Where the game runs no such lines, a source on the regional road network
 * counts, as every building there is then served.
 */
function feedsCity(
	world: World,
	network: UtilityNetwork,
	regional: number,
): (building: Building) => boolean {
	if (!networkOn(world.data.config.settings, network)) {
		return (building) => building.network === regional;
	}
	let components = cityComponents(world, network);
	let graph = world.utilityNetwork(network);
	return (building) => {
		let access = graph.accessOf(building);
		return access !== null && components.has(access);
	};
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
		["funds", !canFund(world, cost)],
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
	let ground = groundOf(world);
	let taken = new Uint8Array(ground.width * ground.height);
	let network = world.network();
	for (let rect of footprints(world, zone, type)) {
		if (refusesAsOccupied(ground, rect) || covers(taken, ground.width, rect)) continue;
		if (!wholly(world, rect, zone, type)) continue;
		mark(taken, ground.width, rect);
		geometry.lots += 1;
		if (regional === null || network.accessOf(rect) !== regional) geometry.noRoad += 1;
		else if (covered(ground, rect, WATER) || isFailure(builder.checkGround(rect, type))) {
			geometry.site += 1;
		}
	}
	cache.set(zone, geometry);
	return geometry;
}

/**
 * What stands on each tile, row-major: `BLOCKED` for a road, line, building or yard, `WATER` for
 * water.
 */
interface Ground {
	revision: number;
	width: number;
	height: number;
	tiles: Uint8Array;
}

const BLOCKED = 1;
const WATER = 2;

/** The ground per world as of its last change, so a day's surveys of every zone share one read of the map. */
const GROUND = new WeakMap<World, Ground>();

/**
 * Marks every tile a road, utility line or building stands on, and every water tile, reading
 * only what the map holds rather than every tile, so its cost follows the built city.
 */
function groundOf(world: World): Ground {
	let cached = GROUND.get(world);
	if (cached?.revision === world.revision) return cached;
	let { width, height } = world.data.config;
	let tiles = new Uint8Array(width * height);
	let block = (x: number, y: number) => {
		if (x >= 0 && y >= 0 && x < width && y < height)
			tiles[y * width + x] = (tiles[y * width + x] ?? 0) | BLOCKED;
	};
	world.layers.transport.eachNonFill((x, y, value) => {
		if (value !== ROAD.none) block(x, y);
	});
	for (let line of UTILITY_NETWORKS) world.utilityLayer(line).eachNonFill(block);
	for (let building of world.buildings()) {
		for (let y = building.y; y < building.y + building.height; y++) {
			for (let x = building.x; x < building.x + building.width; x++) block(x, y);
		}
		for (let yard of yardRects(building)) {
			for (let y = yard.y; y < yard.y + yard.height; y++) {
				for (let x = yard.x; x < yard.x + yard.width; x++) block(x, y);
			}
		}
	}
	world.layers.terrain.eachNonFill((x, y, value) => {
		if (value === TERRAIN.water) tiles[y * width + x] = (tiles[y * width + x] ?? 0) | WATER;
	});
	let ground = { revision: world.revision, width, height, tiles };
	GROUND.set(world, ground);
	return ground;
}

/**
 * Whether developers find `rect` taken: a road, line, building or another lot's yard stands on it
 * and no tile is water, which the site check reports first. Most footprints in a built city are
 * taken, so the survey settles them here without building a refusal for each.
 */
export function occupied(world: World, rect: Rect): boolean {
	return refusesAsOccupied(groundOf(world), rect);
}

/** `occupied` over a ground already read; `rect` lies on the map, as every footprint does. */
function refusesAsOccupied(ground: Ground, rect: Rect): boolean {
	let found = 0;
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		let row = y * ground.width;
		for (let x = rect.x; x < rect.x + rect.width; x++) found |= ground.tiles[row + x] ?? 0;
	}
	return found === BLOCKED;
}

/** Whether any tile of `rect` carries `flag` on the ground read. */
function covered(ground: Ground, rect: Rect, flag: number): boolean {
	return coveredAt(ground, rect.x, rect.y, rect.width, rect.height, flag);
}

/** `covered` for the rectangle at `x`, `y`, so a scan rejects a footprint before making one. */
function coveredAt(
	ground: Ground,
	x: number,
	y: number,
	width: number,
	height: number,
	flag: number,
): boolean {
	for (let row = y; row < y + height; row++) {
		let start = row * ground.width;
		for (let column = x; column < x + width; column++) {
			if ((ground.tiles[start + column] ?? 0) & flag) return true;
		}
	}
	return false;
}

/** Whether any tile of `rect` is set in `mask`, a row-major map `width` tiles across. */
function covers(mask: Uint8Array, width: number, rect: Rect): boolean {
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		for (let x = rect.x; x < rect.x + rect.width; x++) if (mask[y * width + x]) return true;
	}
	return false;
}

/** Sets every tile of `rect` in `mask`. */
function mark(mask: Uint8Array, width: number, rect: Rect) {
	for (let y = rect.y; y < rect.y + rect.height; y++)
		mask.fill(1, y * width + rect.x, y * width + rect.x + rect.width);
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
 * Every footprint for `type` whose corner tile is zoned `zone` and that fits on the map, in row
 * order, read from the plan index rather than every tile of the map.
 * @yields Each footprint, overlapping ones included.
 */
function* footprints(world: World, zone: Zone, type: BuildingType): Generator<Rect> {
	let { zoning } = world.layers;
	for (let index of planIndex(world).tiles.get(zone) ?? []) {
		let x = index % zoning.width;
		let y = Math.floor(index / zoning.width);
		if (x + type.width > zoning.width || y + type.height > zoning.height) continue;
		yield { x, y, width: type.width, height: type.height };
	}
}

/**
 * Raises one building for `demand` on `zone`, or returns null when no type fits the demand, no
 * site qualifies or the developers cannot pay. The site is drawn at random among the most
 * closed-in valid ones, listed in row order, so the same seed picks the same site.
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
	unsewered: SewerTally,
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
		let place = (each: BuildingType) =>
			placeType(world, builder, zone, each, regional, random, businesses, cache, unsewered);
		let placed = place(type);
		if (!placed && mayNeedSewer(world, type)) {
			let unpiped = group.filter((each) => !mayNeedSewer(world, each));
			if (unpiped.length > 0) {
				type = random.pick(unpiped);
				placed = place(type);
			}
		}
		if (placed) {
			headroom.electricity -= type.capabilities.electricityDemand ?? 0;
			headroom.water -= type.capabilities.waterDemand ?? 0;
			return type;
		}
	}
	return null;
}

/**
 * Starts `type` on a closed-in site that pays for it, when the developers can fund it, leasing
 * its lot; whether it started. A tier's type that cannot start leaves the tier below to try, and
 * lots passed over for want of a sewer are counted in `unsewered` the first time it surveys them.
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
	unsewered: SewerTally,
): boolean {
	if (!canFund(world, outlay(world, type))) return false;
	let found = cache.get(type.id);
	if (found === undefined) {
		let survey = surveySites(world, builder, zone, type, regional);
		for (let [id, lots] of survey.unsewered) unsewered.set(id, (unsewered.get(id) ?? 0) + lots);
		let ground = groundOf(world);
		let closed = (x: number, y: number) => closedOnGround(world, ground, zone, x, y);
		found = paying(world, survey.sites, type, zone).map((rect) => ({
			rect,
			contact: contactOf(rect, closed),
		}));
		cache.set(type.id, found);
	}
	if (found.length === 0) return false;
	let slack = world.random("site-variety").bool(LOOSE_SITE_CHANCE) ? LOOSE_SITE_SLACK : 0;
	let site = random.pick(snuggest(found, slack)).rect;
	let lent = borrowFor(world, outlay(world, type));
	let placed = builder.place(type, site, businesses);
	if (isFailure(placed)) {
		repayUnspent(world, lent);
		return false;
	}
	let use = USE_FOR_ZONE[zone];
	if (use !== null)
		builder.lease(site, use, businesses, landPremium(world, type, locationRent(world, site, zone)));
	let taken = [site];
	if (placed.data !== null) {
		let claims = claimYards(world, zone, grow(site, 2 * yardReach(site)), placed.data);
		applyClaims(world, claims);
		for (let tiles of claims.values()) {
			taken.push(...yardRects({ yard: encodeYard(tiles, world.data.config.width) }));
		}
	}
	let closed = (x: number, y: number) => closedInWorld(world, zone, x, y);
	for (let [id, sites] of cache) cache.set(id, afterTaking(sites, taken, closed));
	return true;
}

/** A free site and how much of its edge is already closed by streets, lots or other land. */
interface Site {
	rect: Rect;
	contact: number;
}

/**
 * The sites whose edge is most closed in, a corner on two streets first, then beside a lot
 * already built, so a block fills from its corners along its streets; `slack` also admits sites
 * that many edge tiles less closed in, so blocks differ.
 */
function snuggest(sites: ReadonlyArray<Site>, slack: number): Site[] {
	let best = -1;
	for (let site of sites) best = Math.max(best, site.contact);
	return sites.filter((site) => site.contact >= best - slack);
}

/**
 * The share of developments that take a site a little less closed in than the snuggest: blocks
 * then come out as back gardens, set-back houses and gardens off the middle, and what no building
 * can use still joins the lots beside it.
 */
const LOOSE_SITE_CHANCE = 0.4;

/** How many edge tiles less closed in a loose site may be than the snuggest. */
const LOOSE_SITE_SLACK = 4;

/**
 * Drops the sites that overlap land just taken and scores again those beside it, since their
 * edges are now closed there; every other site keeps its score.
 */
function afterTaking(
	sites: ReadonlyArray<Site>,
	taken: ReadonlyArray<Rect>,
	closed: (x: number, y: number) => boolean,
): Site[] {
	let near = taken.map((rect) => grow(rect, 1));
	let kept: Site[] = [];
	for (let site of sites) {
		if (taken.some((rect) => rectsOverlap(rect, site.rect))) continue;
		if (near.some((rect) => rectsOverlap(rect, site.rect)))
			kept.push({ rect: site.rect, contact: contactOf(site.rect, closed) });
		else kept.push(site);
	}
	return kept;
}

/** How many tiles along `rect`'s four sides are closed, corners left out. */
function contactOf(rect: Rect, closed: (x: number, y: number) => boolean): number {
	let count = 0;
	for (let x = rect.x; x < rect.x + rect.width; x++) {
		if (closed(x, rect.y - 1)) count += 1;
		if (closed(x, rect.y + rect.height)) count += 1;
	}
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		if (closed(rect.x - 1, y)) count += 1;
		if (closed(rect.x + rect.width, y)) count += 1;
	}
	return count;
}

/** Whether a tile closes a site's edge, read from a ground already measured: off the map, built, water or another zone. */
function closedOnGround(world: World, ground: Ground, zone: Zone, x: number, y: number): boolean {
	if (x < 0 || y < 0 || x >= ground.width || y >= ground.height) return true;
	if ((ground.tiles[y * ground.width + x] ?? 0) !== 0) return true;
	return world.layers.zoning.get({ x, y }) !== zone;
}

/** `closedOnGround` read from the live world, for the few tiles beside land just taken. */
function closedInWorld(world: World, zone: Zone, x: number, y: number): boolean {
	let point = { x, y };
	if (!world.layers.zoning.inBounds(point)) return true;
	if (world.layers.zoning.get(point) !== zone) return true;
	if (world.layers.transport.get(point) !== ROAD.none) return true;
	if (world.layers.terrain.get(point) === TERRAIN.water) return true;
	return (
		world.buildingAt(point) !== undefined ||
		world.yardAt(point) !== undefined ||
		world.hasLine(point)
	);
}

/** `rect` grown by `by` tiles on every side. */
function grow(rect: Rect, by: number): Rect {
	return {
		x: rect.x - by,
		y: rect.y - by,
		width: rect.width + 2 * by,
		height: rect.height + 2 * by,
	};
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
	let options: Array<{ building: Building; type: BuildingType; gain: number; site: Rect }> = [];
	let sewers = world.utilityNetwork("sewer");
	for (let building of world.buildings()) {
		if (building.owner !== businesses || building.status !== "operating") continue;
		let old = world.content.buildings[building.type];
		if (old === undefined || old.developer !== "zone" || !(old.zones ?? []).includes(zone))
			continue;
		let lot: LotShape | null = null;
		for (let type of typesForZone(zone, world.content.buildings)) {
			let gain = capacityOf(type) - capacityOf(old);
			if (gain < capacityOf(old) || demand < gain / 2) continue;
			lot ??= lotShape(world, building);
			let site = siteInLot(world, lot, building, type, zone);
			if (site === null) continue;
			let tier = lowestTierUnder(world, site);
			let required = requiredTier(tiers, type.floors ?? 1);
			if (required < 0 || required > tier) continue;
			if (gain < capacityOf(old) || demand < gain / 2) continue;
			let power =
				(type.capabilities.electricityDemand ?? 0) - (old.capabilities.electricityDemand ?? 0);
			let water = (type.capabilities.waterDemand ?? 0) - (old.capabilities.waterDemand ?? 0);
			if (power > headroom.electricity || water > headroom.water) continue;
			let needed = tiers[required]?.minLocationRent ?? 0;
			if (needed > 0) {
				if (locationRent(world, site, zone) < needed) continue;
			}
			if (!canFund(world, outlay(world, type))) continue;
			let replacing = old.capabilities.housing ?? 0;
			if (needsSewer(world, type, site, replacing) && sewers.accessOf(site) === null) {
				continue;
			}
			options.push({ building, type, gain, site });
		}
	}
	if (options.length === 0) return null;
	let choice = random.pick(options);
	let { building, type, gain, site } = choice;
	let old = world.content.buildings[building.type];
	let lent = borrowFor(world, outlay(world, type));
	if (isFailure(builder.redevelop(building.id, type, site))) {
		repayUnspent(world, lent);
		return null;
	}
	headroom.electricity -=
		(type.capabilities.electricityDemand ?? 0) - (old?.capabilities.electricityDemand ?? 0);
	headroom.water -= (type.capabilities.waterDemand ?? 0) - (old?.capabilities.waterDemand ?? 0);
	return { type, gain };
}

/** A lot's tiles, footprint and yard, with the rectangle that bounds them. */
interface LotShape {
	bounds: Rect;
	tiles: Set<number>;
}

/** The tiles `building`'s lot holds and their bounds. */
function lotShape(world: World, building: Building): LotShape {
	let width = world.data.config.width;
	let bounds = { x: building.x, y: building.y, width: building.width, height: building.height };
	let right = building.x + building.width;
	let bottom = building.y + building.height;
	for (let rect of yardRects(building)) {
		bounds.x = Math.min(bounds.x, rect.x);
		bounds.y = Math.min(bounds.y, rect.y);
		right = Math.max(right, rect.x + rect.width);
		bottom = Math.max(bottom, rect.y + rect.height);
	}
	bounds.width = right - bounds.x;
	bounds.height = bottom - bounds.y;
	let tiles = new Set([...rectIndexes(building, width), ...yardIndexes(building, width)]);
	return { bounds, tiles };
}

/**
 * Where `type` could replace `building` within its lot: its own footprint when the type fits it,
 * otherwise the first spot in row order wholly on the lot and zoned `zone` with the building's
 * street beside it. Null when the lot holds no such spot.
 */
function siteInLot(
	world: World,
	lot: LotShape,
	building: Building,
	type: BuildingType,
	zone: Zone,
): Rect | null {
	if (type.width === building.width && type.height === building.height) {
		return { x: building.x, y: building.y, width: building.width, height: building.height };
	}
	if (lot.tiles.size < type.width * type.height) return null;
	let width = world.data.config.width;
	let network = world.network();
	let { bounds } = lot;
	for (let y = bounds.y; y + type.height <= bounds.y + bounds.height; y++) {
		for (let x = bounds.x; x + type.width <= bounds.x + bounds.width; x++) {
			let rect = { x, y, width: type.width, height: type.height };
			if (!rectIndexes(rect, width).every((index) => lot.tiles.has(index))) continue;
			if (!wholly(world, rect, zone, type)) continue;
			if (network.accessOf(rect) !== building.network) continue;
			return rect;
		}
	}
	return null;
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
		if (!canFund(world, outlay(world, type))) return "funds";
		let { sites, soft, unsewered } = surveySites(world, builder, zone, type, regional);
		if (sites.length === 0) {
			if (unsewered.size > 0) return "sewer";
			return soft > 0 ? "soil" : "lot";
		}
		return paying(world, sites, type, zone).length === 0 ? "land-value" : "lot";
	});
	return { type: type.id, floors: type.floors ?? 1, block };
}

/**
 * The sites `type` could stand on, how many more the ground under them was too soft for, and
 * by neighbourhood those no sewer reached when `type` needs one. Footprints with water, a road,
 * a line or a building on them are refused before the ground is weighed, so only clear ones
 * are checked.
 */
function surveySites(
	world: World,
	builder: Builder,
	zone: Zone,
	type: BuildingType,
	regional: number,
): { sites: Rect[]; soft: number; unsewered: SewerTally } {
	let sites: Rect[] = [];
	let soft = 0;
	let unsewered: SewerTally = new Map();
	let sewers = mayNeedSewer(world, type) ? world.utilityNetwork("sewer") : null;
	let network = world.network();
	let ground = groundOf(world);
	let { width } = ground;
	for (let index of planIndex(world).tiles.get(zone) ?? []) {
		let x = index % width;
		let y = Math.floor(index / width);
		if (x + type.width > width || y + type.height > ground.height) continue;
		if (coveredAt(ground, x, y, type.width, type.height, BLOCKED | WATER)) continue;
		let rect = { x, y, width: type.width, height: type.height };
		if (!wholly(world, rect, zone, type) || network.accessOf(rect) !== regional) continue;
		if (sewers !== null && needsSewer(world, type, rect) && sewers.accessOf(rect) === null) {
			let id = neighbourhoodAt(world, rect)?.id ?? "";
			unsewered.set(id, (unsewered.get(id) ?? 0) + 1);
			continue;
		}
		let answer = builder.checkGround(rect, type);
		if (isFailure(answer)) {
			if (answer.error.code === "soft-ground") soft += 1;
			continue;
		}
		sites.push(rect);
	}
	return { sites, soft, unsewered };
}

/**
 * The sites found today for each type id, so a day of many starts scans the map once per type.
 * Placing a building only takes land, so dropping the sites its lot overlaps keeps the rest valid.
 */
type SiteCache = Map<string, Site[]>;

/** Lots passed over today for want of a sewer, by neighbourhood id; `""` for unnamed land. */
type SewerTally = Map<string, number>;

/**
 * What a zone's day tells of developers waiting for sewers: the lots they passed over, by
 * neighbourhood id and in all, and the name of the one holding most, on a day nothing needing a
 * sewer started; null otherwise.
 */
function sewerWanted(
	world: World,
	unsewered: SewerTally,
	started: Record<string, number>,
): { lots: number; neighbourhood: string; waiting: Record<string, number> } | null {
	if (unsewered.size === 0) return null;
	let types = world.content.buildings;
	for (let id of Object.keys(started)) {
		let type = types[id];
		if (type !== undefined && mayNeedSewer(world, type)) return null;
	}
	let lots = 0;
	let most = { id: "", lots: -1 };
	for (let [id, count] of [...unsewered].sort(([a], [b]) => compareIds(a, b))) {
		lots += count;
		if (count > most.lots) most = { id, lots: count };
	}
	let named = world.data.neighbourhoods.find((each) => each.id === most.id);
	return { lots, neighbourhood: named?.name ?? "", waiting: Object.fromEntries(unsewered) };
}

/** The construction requests development makes during one tick. */
interface Builder {
	/** Checks only the ground rules for `type` on `rect`, which nothing stands on and no water covers. */
	checkGround(rect: Rect, type: BuildingType): ConstructionAnswer;
	/** Pays for and starts `type` on `rect` from `account`. */
	place(type: BuildingType, rect: Rect, account: string): ConstructionAnswer;
	/** Replaces the standing building `id` with a new one of `type` on `site`, within its lot. */
	redevelop(id: string, type: BuildingType, site: Rect): ConstructionAnswer;
	/** Leases `rect` to `account` for `use` at `premium` centavos. */
	lease(rect: Rect, use: LeaseUse, account: string, premium: number): void;
}

/** Routes development's site checks and placements to the construction owner. */
function builderFor(ctx: SystemContext): Builder {
	return {
		checkGround(rect, type) {
			return ctx.request("construction", {
				kind: "check-ground",
				footprint: rect,
				site: type.site,
			});
		},
		place(type, rect, account) {
			return ctx.request("construction", {
				kind: "place-building",
				type: type.id,
				footprint: rect,
				actor: account,
			});
		},
		redevelop(id, type, site) {
			return ctx.request("construction", {
				kind: "redevelop",
				building: id,
				type: type.id,
				footprint: site,
			});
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

/** Each zone's tiles, row by row, and the highest density tier on any of them. */
interface PlanIndex {
	revision: number;
	/** Row-major tile indexes zoned for each zone, in row order. */
	tiles: Map<Zone, number[]>;
	highest: Map<Zone, number>;
}

/** The plan index per world, as of its last change to the plan. */
const PLAN_INDEX = new WeakMap<World, PlanIndex>();

/**
 * The tiles of each zone and their highest density tier. The plan changes only when a tile is
 * zoned or its tier set, so a day with no such change reuses the last scan, and surveys walk
 * only zoned tiles: an empty map costs nothing to survey however large it is.
 */
function planIndex(world: World): PlanIndex {
	let cached = PLAN_INDEX.get(world);
	if (cached?.revision === world.planRevision) return cached;
	let { zoning, density } = world.layers;
	let tiles = new Map<Zone, number[]>();
	let highest = new Map<Zone, number>();
	for (let y = 0; y < zoning.height; y++) {
		for (let x = 0; x < zoning.width; x++) {
			let zone = zoning.get({ x, y }) as Zone;
			if (zone === ZONE.none) continue;
			let list = tiles.get(zone) ?? [];
			list.push(y * zoning.width + x);
			tiles.set(zone, list);
			let tier = density.get({ x, y });
			if (tier > (highest.get(zone) ?? -1)) highest.set(zone, tier);
		}
	}
	let index = { revision: world.planRevision, tiles, highest };
	PLAN_INDEX.set(world, index);
	return index;
}

/** The highest density tier any tile of each zone stands at. */
function highestTiers(world: World): Map<Zone, number> {
	return planIndex(world).highest;
}

/**
 * The sites among `sites` where `type` pays off: those whose location commands at least the
 * rent premium its density tier asks, the land value tall buildings need. A type the lowest
 * tiers allow pays off anywhere.
 */
function paying(world: World, sites: Rect[], type: BuildingType, zone: Zone): Rect[] {
	let tiers = world.content.densities;
	let needed = tiers[requiredTier(tiers, type.floors ?? 1)]?.minLocationRent ?? 0;
	if (needed <= 0 || sites.length === 0) return sites;
	return sites.filter((site) => locationRent(world, site, zone) >= needed);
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
 * The share of the rent level a developer expects while homes stand empty: the market's multiple
 * when it has fallen below the level, so land is worth less in a city with homes to spare.
 */
function slackLevel(world: World): number {
	if (world.data.config.settings.vacancyRents !== "fall") return 1;
	return Math.min(1, world.data.stats.housing?.scarcity ?? 1);
}

/** Residents below which land keeps its value on list rent, so a new town's start is unchanged. */
export const VALUATION_START = 5_000;

/** Residents from which land is valued wholly on the rent its residents pay. */
export const VALUATION_FULL = 15_000;

/**
 * The share of list rent land is valued on: what households pay in cash, at the town's wage
 * level, phased in from `VALUATION_START` residents to `VALUATION_FULL`. A whole share under
 * list-rent valuation, in a small town, and before the first month's rents are known.
 */
export function paidLevel(world: World): number {
	if (world.data.config.settings.landValuation !== "rent-paid") return 1;
	let paid = world.data.stats.paidRentShare;
	if (paid === undefined) return 1;
	let phase = (world.data.stats.population - VALUATION_START) / (VALUATION_FULL - VALUATION_START);
	let weight = Math.min(1, Math.max(0, phase));
	return 1 - weight * (1 - Math.min(1, paid * wageLevel(world)));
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
	let rent =
		(world.data.config.prices.rentPerSquareMeter + (area > 0 ? location / area : 0)) *
		slackLevel(world) *
		paidLevel(world);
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
