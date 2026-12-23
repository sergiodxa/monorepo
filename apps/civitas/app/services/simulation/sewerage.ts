/**
 * The city's sewerage as the player sees it: which buildings a sewer collects from and which
 * rely on a cesspit, what each sewer network's works treat, and the streets of each
 * neighbourhood still waiting for a sewer, worked out once a day from the saved city.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingType } from "./catalog";
import type { Point, Rect } from "./geometry";
import type {
	SanitationBuilding,
	SanitationCause,
	SanitationLoads,
	SanitationResult,
} from "./sanitation";
import type { Building, SanitationStats } from "./types";
import type { World } from "./world";

import { DAY, YEAR } from "./calendar";
import { ROAD } from "./catalog";
import { elevationAt } from "./elevation";
import { compareIds } from "./graph";
import { depthToWater, headOf } from "./hydrology";
import { insideLimits } from "./limits";
import { lotArea } from "./lots";
import { neighbourhoodAt } from "./neighbourhoods";
import { solveSanitation } from "./sanitation";
import { soilClass } from "./soil";
import { capabilitiesOf } from "./technology";

/** Share of the water a building is delivered that it returns as wastewater. */
export const WASTEWATER_RETURN = 0.8;

/** kg of biochemical oxygen demand in a m³ of wastewater: 60 g a person in 0.25 m³. */
const BOD_PER_M3 = 0.24;

/** kg of nitrogen in a m³ of wastewater: 12 g a person in 0.25 m³. */
const NITROGEN_PER_M3 = 0.048;

/** How one building's wastewater leaves it today. */
export interface BuildingSewerage {
	/** Whether a sewer runs along its edge; otherwise it drains to a cesspit on its lot. */
	sewered: boolean;
	/** m³ a day it returns as wastewater. */
	wastewater: number;
	/** Share of that wastewater treated, when sewered, or soaked away, when on a cesspit. */
	service: number;
	cause: SanitationCause | null;
}

/** One sewer network: the works on it and its day's flows, in m³ a day. */
export interface SewerNetwork {
	/** Its outfalls and treatment works, in id order. */
	outfalls: string[];
	works: string[];
	/** m³ a day its working treatment works can treat. */
	capacity: number;
	/** Buildings it collects from. */
	buildings: number;
	collected: number;
	treated: number;
	untreated: number;
	/** Collected sewage with nowhere to go, backing up where it was made. */
	overflow: number;
	/** The part of `overflow` backing up below the outfall, for want of a lift station. */
	unlifted: number;
	/** kg a day of what its outfalls discharge, after whatever treatment it had. */
	loads: SanitationLoads;
}

/** The city's sewerage on one day. */
export interface Sewerage {
	/** The day, counted from the start of the game, it describes. */
	day: number;
	/** Every building that makes wastewater, by id. */
	buildings: Record<string, BuildingSewerage>;
	/** Every sewer network that collects from or serves anything, largest first. */
	networks: SewerNetwork[];
	/** What cesspits take: the buildings on them, and m³ a day made, soaked away and surfacing. */
	onSite: {
		buildings: number;
		wastewater: number;
		absorbed: number;
		overflow: number;
		/** kg of nitrogen a day the soaked-away sewage carries down to the water table. */
		nitrogen?: number;
	};
}

/** Whether this game simulates sewers, treatment works and cesspits. */
export function sanitationModelled(world: World): boolean {
	return world.data.config.settings.sanitation === "modelled";
}

/** How long a city that takes up sanitation mid-game is spared what it costs: a year. */
export const SANITATION_GRACE = YEAR;

/**
 * Whether the city took up sanitation mid-game and is still within its year of grace, in which
 * no lot waits for a sewer and overflow calls for no extra care.
 */
export function sanitationGraced(world: World): boolean {
	let until = world.data.sanitationGrace;
	return until !== undefined && world.data.time < until;
}

/**
 * Residents a hectare above which a block's homes outgrow what cesspits in its lots absorb, so
 * new homes that dense need a sewer under the `dense` requirement.
 */
export const DENSE_RESIDENTS_PER_HECTARE = 150;

/** Square metres in a hectare. */
const HECTARE = 10_000;

/** Whether a type houses more than `DENSE_RESIDENTS_PER_HECTARE` on its footprint at `tileSize`. */
export function isDense(type: BuildingType, tileSize: number): boolean {
	let housing = type.capabilities.housing ?? 0;
	if (housing <= 0) return false;
	let hectares = (type.width * type.height * tileSize ** 2) / HECTARE;
	return housing / hectares > DENSE_RESIDENTS_PER_HECTARE;
}

/**
 * Whether the game's requirement can hold `type` back for want of a sewer: sanitation is
 * simulated, and it is a zoned building under `everywhere` or a dense home under `dense`.
 */
export function mayNeedSewer(world: World, type: BuildingType): boolean {
	if (!sanitationModelled(world) || type.developer !== "zone" || sanitationGraced(world)) {
		return false;
	}
	let requirement = world.data.config.settings.sewerRequirement;
	if (requirement === "everywhere") return true;
	return requirement === "dense" && isDense(type, world.data.config.tileSizeMeters);
}

/**
 * Whether developers may start `type` on `rect` only where a sewer reaches it: always when the
 * requirement holds it back everywhere, and under `dense` once the homes of the hectare around
 * the lot, with the new ones and less the `replacing` ones, pass `DENSE_RESIDENTS_PER_HECTARE`.
 * The hectare counts the homes standing or under way at the start of the day.
 */
export function needsSewer(world: World, type: BuildingType, rect: Rect, replacing = 0): boolean {
	if (!mayNeedSewer(world, type)) return false;
	if (world.data.config.settings.sewerRequirement === "everywhere") return true;
	let blocks = homeBlocks(world);
	let x = Math.floor((rect.x + rect.width / 2) / blocks.size);
	let y = Math.floor((rect.y + rect.height / 2) / blocks.size);
	let homes = blocks.homes.get(`${x},${y}`) ?? 0;
	let hectares = (blocks.size * world.data.config.tileSizeMeters) ** 2 / HECTARE;
	let after = homes + (type.capabilities.housing ?? 0) - replacing;
	return after / hectares > DENSE_RESIDENTS_PER_HECTARE;
}

/** Homes by block of about a hectare, as the day began. */
interface HomeBlocks {
	day: number;
	/** Tiles along a block's side. */
	size: number;
	/** Homes in each block, by `x,y` of the block holding each building's centre. */
	homes: Map<string, number>;
}

/** Each world's homes by block, kept for the day. */
const HOME_BLOCKS = new WeakMap<World, HomeBlocks>();

/** The homes of every block about a hectare across, counted once a day. */
function homeBlocks(world: World): HomeBlocks {
	let day = Math.floor(world.data.time / DAY);
	let found = HOME_BLOCKS.get(world);
	if (found !== undefined && found.day === day) return found;
	let size = Math.max(1, Math.round(Math.sqrt(HECTARE) / world.data.config.tileSizeMeters));
	let homes = new Map<string, number>();
	for (let building of world.buildings()) {
		let housing = world.content.buildings[building.type]?.capabilities.housing ?? 0;
		if (housing <= 0) continue;
		let x = Math.floor((building.x + building.width / 2) / size);
		let y = Math.floor((building.y + building.height / 2) / size);
		homes.set(`${x},${y}`, (homes.get(`${x},${y}`) ?? 0) + housing);
	}
	found = { day, size, homes };
	HOME_BLOCKS.set(world, found);
	return found;
}

/** Whether a type takes in sewage: an outfall, or a work that treats it. */
export function isSewerageWork(type: BuildingType): boolean {
	return (
		type.outfall === true ||
		(type.capabilities.wastewaterTreatment ?? 0) > 0 ||
		(type.capabilities.wastewaterLift ?? 0) > 0
	);
}

/** Each world's accounts with an outfall standing, kept while its revision holds. */
const OUTFALL_OWNERS = new WeakMap<World, { revision: number; owners: Set<string> }>();

/**
 * Whether streets `account` builds lay a sewer: sanitation is simulated and the account owns an
 * outfall, built or under way, so every new street joins a network with somewhere to drain.
 */
export function laysSewers(world: World, account: string): boolean {
	if (!sanitationModelled(world)) return false;
	let cached = OUTFALL_OWNERS.get(world);
	if (cached === undefined || cached.revision !== world.revision) {
		let owners = new Set<string>();
		for (let building of world.buildings()) {
			if (world.content.buildings[building.type]?.outfall === true) owners.add(building.owner);
		}
		cached = { revision: world.revision, owners };
		OUTFALL_OWNERS.set(world, cached);
	}
	return cached.owners.has(account);
}

/** The ground height, m, of `account`'s lowest outfall, built or under way; Infinity with none. */
export function lowestOutfallLevel(world: World, account: string): number {
	let lowest = Infinity;
	for (let building of world.buildings()) {
		if (building.owner !== account) continue;
		if (world.content.buildings[building.type]?.outfall !== true) continue;
		lowest = Math.min(lowest, elevationAt(world, centreOf(building)));
	}
	return lowest;
}

/** Homes, buildings with residents, whose ground lies below `level`, by neighbourhood id. */
export function homesBelow(world: World, level: number): Map<string, number> {
	let below = new Map<string, number>();
	if (level === Infinity) return below;
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		if (elevationAt(world, centreOf(building)) >= level) continue;
		let id = neighbourhoodAt(world, building)?.id ?? "";
		below.set(id, (below.get(id) ?? 0) + 1);
	}
	return below;
}

/** Homes whose sewage backs up below their outfall today, with the lowest of them. */
export interface BackedUp {
	homes: number;
	people: number;
	lowest: Building;
}

/** Today's homes backing up below their outfall, by neighbourhood id, in id order. */
export function backedUpHomes(world: World): Map<string, BackedUp> {
	let drained = sewerageOf(world).buildings;
	let found = new Map<string, BackedUp>();
	let levels = new Map<string, number>();
	for (let building of world.buildings()) {
		if (building.residents <= 0 || drained[building.id]?.cause !== "below-outfall") continue;
		let id = neighbourhoodAt(world, building)?.id ?? "";
		let level = elevationAt(world, centreOf(building));
		let entry = found.get(id);
		if (entry === undefined) {
			found.set(id, { homes: 1, people: building.residents, lowest: building });
			levels.set(id, level);
			continue;
		}
		entry.homes += 1;
		entry.people += building.residents;
		if (level < (levels.get(id) ?? Infinity)) {
			entry.lowest = building;
			levels.set(id, level);
		}
	}
	return new Map([...found].sort(([a], [b]) => compareIds(a, b)));
}

/** Each world's sewerage, kept for the day and the sewer lines it was worked out on. */
const SEWERAGE = new WeakMap<World, { day: number; lines: object; sewerage: Sewerage }>();

/**
 * The city's sewerage today, worked out on the first read of each day or after its sewers
 * change, from what the save holds: a game without sanitation has an empty one.
 */
export function sewerageOf(world: World): Sewerage {
	let day = Math.floor(world.data.time / DAY);
	let lines = world.utilityNetwork("sewer");
	let cached = SEWERAGE.get(world);
	if (cached !== undefined && cached.day === day && cached.lines === lines) return cached.sewerage;
	let sewerage = sanitationModelled(world) ? solveSewerage(world, day) : emptySewerage(day);
	SEWERAGE.set(world, { day, lines, sewerage });
	return sewerage;
}

/** A day with no wastewater anywhere. */
function emptySewerage(day: number): Sewerage {
	return {
		day,
		buildings: {},
		networks: [],
		onSite: { buildings: 0, wastewater: 0, absorbed: 0, overflow: 0 },
	};
}

/** What one sewer network is made of before it is solved. */
interface Gathered {
	buildings: SanitationBuilding[];
	/** Each building's ground height, m, by id, to tell what lies below the outfall. */
	levels: Map<string, number>;
	/** The ground height, m, of its lowest outfall; sewage reaches it by gravity from above it. */
	outfallLevel: number;
	/** m³ a day its working lift stations pump up from ground below the outfall. */
	lift: number;
	outfalls: string[];
	works: string[];
	capacity: number;
	bodRemoved: number;
	nitrogenRemoved: number;
}

/**
 * Solves every sewer network and every cesspit for `day`. A network's treatment removes the
 * capacity-weighted share of each load its works remove, and a work needing power treats in
 * proportion to the power it gets.
 */
function solveSewerage(world: World, day: number): Sewerage {
	let graph = world.utilityNetwork("sewer");
	let networks = new Map<number, Gathered>();
	let gathered = (component: number) => {
		let found = networks.get(component);
		if (found === undefined) {
			found = {
				buildings: [],
				levels: new Map(),
				outfallLevel: Infinity,
				lift: 0,
				outfalls: [],
				works: [],
				capacity: 0,
				bodRemoved: 0,
				nitrogenRemoved: 0,
			};
			networks.set(component, found);
		}
		return found;
	};
	let onSite: SanitationBuilding[] = [];
	let reach = reachOf(graph);
	let grounds = groundsOf(world);
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let heads = world.data.aquifers.map((aquifer) => headOf(aquifer, tileArea));
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		let type = world.content.buildings[building.type];
		if (type === undefined) continue;
		let component = reach.get(building.id);
		if (component === undefined) {
			component = graph.accessOf(building);
			reach.set(building.id, component);
		}
		let place = grounds.get(building.id);
		if (place === undefined) {
			place = groundOf(world, building);
			grounds.set(building.id, place);
		}
		if (component !== null && isSewerageWork(type))
			addWork(gathered(component), building, type, world);
		let made = wastewaterOf(world, building);
		if (made <= 0) continue;
		let entry: SanitationBuilding = {
			id: building.id,
			wastewater: made,
			loads: { bod: made * BOD_PER_M3, nitrogen: made * NITROGEN_PER_M3 },
			sewered: component !== null,
			onSiteAbsorption: place.absorption * lotArea(building, world.data.config.tileSizeMeters),
			waterTableDepth:
				place.aquifer < 0 ? Infinity : depthToWater(place.elevation, heads[place.aquifer] ?? 0),
		};
		if (component === null) onSite.push(entry);
		else {
			let network = gathered(component);
			network.buildings.push(entry);
			network.levels.set(building.id, place.elevation);
		}
	}
	let sewerage = emptySewerage(day);
	for (let network of networks.values()) {
		if (network.buildings.length === 0 && network.outfalls.length === 0) continue;
		let capacity = network.capacity;
		let { reached, unlifted } = liftedOf(network);
		let result = solveSanitation({
			buildings: reached,
			treatmentCapacity: capacity,
			removal: {
				bod: capacity > 0 ? network.bodRemoved / capacity : 0,
				nitrogen: capacity > 0 ? network.nitrogenRemoved / capacity : 0,
			},
			outfall: network.outfalls.length > 0,
			liftEnergy: 0,
		});
		record(sewerage, reached, result, true);
		let backedUp = backUp(sewerage, unlifted);
		sewerage.networks.push({
			outfalls: network.outfalls.sort(compareIds),
			works: network.works.sort(compareIds),
			capacity,
			buildings: network.buildings.length,
			collected: result.generated,
			loads: result.outfallLoads,
			treated: result.treated,
			untreated: result.untreated,
			overflow: result.overflow + backedUp,
			unlifted: backedUp,
		});
	}
	sewerage.networks.sort((a, b) => b.buildings - a.buildings || b.capacity - a.capacity);
	let cesspits = solveSanitation({
		buildings: onSite,
		treatmentCapacity: 0,
		removal: { bod: 0, nitrogen: 0 },
		outfall: false,
		liftEnergy: 0,
	});
	record(sewerage, onSite, cesspits, false);
	sewerage.onSite = {
		buildings: onSite.length,
		wastewater: cesspits.generated,
		absorbed: cesspits.absorbed,
		overflow: cesspits.overflow,
		nitrogen: cesspits.aquiferNitrogen,
	};
	return sewerage;
}

/**
 * A network's buildings split by whether their sewage reaches the outfall: by gravity from ground
 * at or above its lowest outfall, or pumped by its lift stations, in listing order while they have
 * room; the rest lie below it unlifted. Without an outfall, every building counts as reached.
 */
function liftedOf(network: Gathered): {
	reached: SanitationBuilding[];
	unlifted: SanitationBuilding[];
} {
	let reached: SanitationBuilding[] = [];
	let unlifted: SanitationBuilding[] = [];
	let room = network.lift;
	for (let building of network.buildings) {
		let level = network.levels.get(building.id) ?? Infinity;
		if (level >= network.outfallLevel) reached.push(building);
		else if (building.wastewater <= room) {
			room -= building.wastewater;
			reached.push(building);
		} else unlifted.push(building);
	}
	return { reached, unlifted };
}

/**
 * Books buildings whose sewage backs up in a sewer below the outfall with nothing to lift it,
 * and returns the m³ a day reaching the surface there.
 */
function backUp(sewerage: Sewerage, unlifted: ReadonlyArray<SanitationBuilding>): number {
	let overflow = 0;
	for (let building of unlifted) {
		overflow += building.wastewater;
		sewerage.buildings[building.id] = {
			sewered: true,
			wastewater: building.wastewater,
			service: building.wastewater > 0 ? 0 : 1,
			cause: building.wastewater > 0 ? "below-outfall" : null,
		};
	}
	return overflow;
}

/**
 * Counts a work into its network: an outfall by id and ground height, a treatment work by what
 * it can treat, a lift station by what it pumps, each in proportion to the power it gets.
 */
function addWork(network: Gathered, building: Building, type: BuildingType, world: World) {
	if (type.outfall === true) {
		network.outfalls.push(building.id);
		network.outfallLevel = Math.min(network.outfallLevel, elevationAt(world, centreOf(building)));
	}
	let lift = capabilitiesOf(building, world.content).wastewaterLift ?? 0;
	if (lift > 0) network.lift += lift * building.service.electricity;
	let rated = capabilitiesOf(building, world.content).wastewaterTreatment ?? 0;
	if (rated <= 0) return;
	if (type.outfall !== true) network.works.push(building.id);
	let powered = (type.capabilities.electricityDemand ?? 0) > 0 ? building.service.electricity : 1;
	let capacity = rated * powered;
	network.capacity += capacity;
	network.bodRemoved += capacity * (type.treatment?.bod ?? 0);
	network.nitrogenRemoved += capacity * (type.treatment?.nitrogen ?? 0);
}

/** Books a solve's buildings, given in the order it was asked, into the day's sewerage. */
function record(
	sewerage: Sewerage,
	asked: ReadonlyArray<SanitationBuilding>,
	result: SanitationResult,
	sewered: boolean,
) {
	for (let [index, building] of result.buildings.entries()) {
		sewerage.buildings[building.id] = {
			sewered,
			wastewater: asked[index]?.wastewater ?? 0,
			service: building.service,
			cause: building.cause,
		};
	}
}

/** m³ a day a building returns as wastewater: its share of the water delivered to it. */
function wastewaterOf(world: World, building: Building): number {
	let demand = capabilitiesOf(building, world.content).waterDemand ?? 0;
	return demand * building.service.water * WASTEWATER_RETURN;
}

/**
 * What the ground under a building gives a cesspit, which holds while it stands: what its soil
 * soaks away a day for each m² of lot, and the aquifer under it with the ground's height.
 */
interface Ground {
	/** m³ a day each m² of soil under its centre soaks away; the lot's area, yard and all, scales it. */
	absorption: number;
	/** The index of the unconfined aquifer under its centre in the world's list, or −1. */
	aquifer: number;
	elevation: number;
}

/** Each sewer graph's network along each building's edge, by building id. */
const REACH = new WeakMap<object, Map<string, number | null>>();

/** The sewer networks worked out so far on `graph`, which a change of sewers replaces. */
function reachOf(graph: object): Map<string, number | null> {
	let found = REACH.get(graph);
	if (found === undefined) {
		found = new Map();
		REACH.set(graph, found);
	}
	return found;
}

/**
 * Each world's grounds by building id, kept across changes of sewers: the ground under a
 * building's centre is never regraded while it stands, and a new building has a new id.
 */
const GROUNDS = new WeakMap<World, Map<string, Ground>>();

/** The grounds worked out so far in `world`. */
function groundsOf(world: World): Map<string, Ground> {
	let found = GROUNDS.get(world);
	if (found === undefined) {
		found = new Map();
		GROUNDS.set(world, found);
	}
	return found;
}

/** What the soil and aquifer under a building give a cesspit on its lot. */
function groundOf(world: World, building: Building): Ground {
	let centre = centreOf(building);
	let aquifer = world.data.aquifers.findIndex(
		(each) =>
			each.kind === "unconfined" &&
			each.extent.some(
				(rect) =>
					centre.x >= rect.x &&
					centre.y >= rect.y &&
					centre.x < rect.x + rect.width &&
					centre.y < rect.y + rect.height,
			),
	);
	return {
		absorption: soilClass(world.layers.soil.get(centre)).onSiteSanitation,
		aquifer,
		elevation: elevationAt(world, centre),
	};
}

/** The tile at a building's centre. */
function centreOf(building: Building): Point {
	return {
		x: building.x + Math.floor(building.width / 2),
		y: building.y + Math.floor(building.height / 2),
	};
}

/**
 * Every neighbourhood's road tiles inside the city's limits that carry no sewer, in row order,
 * by neighbourhood id, and under `""` those in land no neighbourhood has been named on yet. A
 * road dividing two neighbourhoods goes to the first one beside it.
 */
export function unseweredStreets(world: World): Map<string, Point[]> {
	let roads = world.layers.transport;
	let sewers = world.utilityLayer("sewer");
	let found = new Map<string, Point[]>();
	for (let y = 0; y < roads.height; y++) {
		for (let x = 0; x < roads.width; x++) {
			let tile = { x, y };
			let road = roads.get(tile);
			if (road === ROAD.none || road === ROAD.highway || road === ROAD.freeway) continue;
			if (sewers.get(tile) !== 0 || !insideLimits(world, tile)) continue;
			let neighbourhood = neighbourhoodBeside(world, tile) ?? "";
			let tiles = found.get(neighbourhood) ?? [];
			tiles.push(tile);
			found.set(neighbourhood, tiles);
		}
	}
	return found;
}

/** The four sides of a tile. */
const SIDES = [
	[0, -1],
	[1, 0],
	[0, 1],
	[-1, 0],
] as const;

/**
 * The sewer each group of `streets` must also lay to join the sewers already laid, so their
 * sewage reaches an outfall: the shortest run along unsewered roads inside the limits, highways
 * included, from the nearest of its streets; empty when one already touches a sewer, and null
 * when no road joins them.
 */
export function sewerJoins(
	world: World,
	streets: ReadonlyMap<string, ReadonlyArray<Point>>,
): Map<string, Point[] | null> {
	let roads = world.layers.transport;
	let sewers = world.utilityLayer("sewer");
	let { width } = world.data.config;
	let previous = new Map<number, number>();
	let queue: number[] = [];
	for (let y = 0; y < roads.height; y++) {
		for (let x = 0; x < width; x++) {
			if (sewers.get({ x, y }) === 0) continue;
			previous.set(y * width + x, -1);
			queue.push(y * width + x);
		}
	}
	let open = (tile: Point) =>
		roads.inBounds(tile) &&
		roads.get(tile) !== ROAD.none &&
		sewers.get(tile) === 0 &&
		insideLimits(world, tile);
	for (let head = 0; head < queue.length; head++) {
		let index = queue[head] ?? 0;
		let x = index % width;
		let y = Math.floor(index / width);
		for (let [dx, dy] of SIDES) {
			let next = { x: x + dx, y: y + dy };
			let key = next.y * width + next.x;
			if (previous.has(key) || !open(next)) continue;
			previous.set(key, index);
			queue.push(key);
		}
	}
	let order = new Map(queue.map((key, at) => [key, at]));
	let joins = new Map<string, Point[] | null>();
	for (let [group, tiles] of streets) {
		let own = new Set(tiles.map((tile) => tile.y * width + tile.x));
		let nearest = [...own]
			.filter((key) => order.has(key))
			.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))[0];
		if (nearest === undefined) {
			joins.set(group, null);
			continue;
		}
		let run: Point[] = [];
		for (let key = previous.get(nearest) ?? -1; key >= 0; key = previous.get(key) ?? -1) {
			if (previous.get(key) === -1) break;
			if (!own.has(key)) run.push({ x: key % width, y: Math.floor(key / width) });
		}
		joins.set(group, run);
	}
	return joins;
}

/** The neighbourhood a road tile belongs to: its own, or else that of the first tile beside it. */
function neighbourhoodBeside(world: World, tile: Point): string | null {
	let own = neighbourhoodAt(world, tile);
	if (own !== null) return own.id;
	for (let [dx, dy] of [
		[0, -1],
		[1, 0],
		[0, 1],
		[-1, 0],
	] as const) {
		let next = { x: tile.x + dx, y: tile.y + dy };
		if (!world.layers.transport.inBounds(next)) continue;
		let beside = neighbourhoodAt(world, next);
		if (beside !== null) return beside.id;
	}
	return null;
}

/**
 * How residents drain today, read from the day's sewerage: on sewers or cesspits, how many live
 * with a cesspit that overflows, weighted by the share of sewage it spills, and the neighbourhood
 * where most of them live.
 */
export function sanitationStats(world: World): SanitationStats {
	let sewerage = sewerageOf(world);
	let stats: SanitationStats = {
		sewered: 0,
		cesspits: 0,
		overflowing: 0,
		worst: "",
		untreated: 0,
		collected: 0,
		overloaded: 0,
	};
	let byNeighbourhood = new Map<string, number>();
	let backedUp = new Map<string, number>();
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		let drained = sewerage.buildings[building.id];
		if (drained === undefined) continue;
		if (drained.sewered) stats.sewered += building.residents;
		else stats.cesspits += building.residents;
		if (drained.cause === "below-outfall") {
			let below = (stats.belowOutfall ??= { homes: 0, people: 0, worst: "" });
			below.homes += 1;
			below.people += building.residents;
			let id = neighbourhoodAt(world, building)?.id ?? "";
			backedUp.set(id, (backedUp.get(id) ?? 0) + building.residents);
			continue;
		}
		if (drained.cause !== "septic-overflow") continue;
		let people = building.residents * spilled(drained);
		stats.overflowing += people;
		let id = neighbourhoodAt(world, building)?.id ?? "";
		byNeighbourhood.set(id, (byNeighbourhood.get(id) ?? 0) + people);
	}
	stats.worst = mostNamed(world, byNeighbourhood);
	if (stats.belowOutfall !== undefined) stats.belowOutfall.worst = mostNamed(world, backedUp);
	for (let network of sewerage.networks) {
		stats.untreated += network.untreated;
		stats.collected += network.collected;
		if (network.works.length > 0) stats.overloaded += network.untreated;
	}
	let river = world.data.riverQuality?.bod;
	if (river !== undefined && river.length > 0) stats.river = Math.max(...river);
	return stats;
}

/**
 * Share of a building's sewage reaching the ground beside it: what its cesspit cannot absorb, or
 * all of it where its sewer lies below the outfall with no lift station to pump it up.
 */
export function spilled(drained: BuildingSewerage): number {
	if (drained.cause !== "septic-overflow" && drained.cause !== "below-outfall") return 0;
	return 1 - drained.service;
}

/** The name of the neighbourhood with the most people in `counts`, ties to the lowest id; "" for none. */
function mostNamed(world: World, counts: ReadonlyMap<string, number>): string {
	let most = { id: "", people: 0 };
	for (let [id, people] of [...counts].sort(([a], [b]) => compareIds(a, b))) {
		if (people > most.people) most = { id, people };
	}
	return world.data.neighbourhoods.find((each) => each.id === most.id)?.name ?? "";
}

/** Steps a building's overflow is rounded to, so a day's drift restamps no land value. */
const OVERFLOW_STEPS = 10;

/**
 * Records which buildings spill sewage today, from a cesspit or a sewer backing up, and how much, in
 * tenths, for the land beside them; a building spilling under a twentieth is left out.
 */
export function noteOverflow(world: World): void {
	let buildings: Record<string, number> = {};
	for (let [id, drained] of Object.entries(sewerageOf(world).buildings)) {
		let share = Math.round(spilled(drained) * OVERFLOW_STEPS) / OVERFLOW_STEPS;
		if (share > 0) buildings[id] = share;
	}
	world.data.sanitationOverflow = { day: Math.floor(world.data.time / DAY), buildings };
}
