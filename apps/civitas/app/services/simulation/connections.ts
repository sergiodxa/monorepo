/**
 * Whether a source stands joined to the networks that supply the city, and the shortest buried
 * route from the city's own lines to it when it does not, so a pump or plant placed out of reach
 * of every line can be offered its connection instead of feeding nobody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingType } from "./catalog";
import type { Point, Rect } from "./geometry";
import type { UtilityNetwork } from "./utility-networks";
import type { World } from "./world";

import { TERRAIN } from "./catalog";
import { neighbors, rectEdgeNeighbors, rectTiles, tileKey } from "./geometry";
import { insideLimits } from "./limits";
import { isSewerageWork, sanitationModelled } from "./sewerage";
import { networkKind, networkOn, UTILITY_NETWORKS } from "./utility-networks";

/** The farthest a connection is laid, in tiles: 5 km on 10 m tiles. */
export const MAX_CONNECTION_TILES = 500;

/** The networks a street carries that this game runs, in solving order. */
export function streetNetworks(world: World): UtilityNetwork[] {
	let { settings } = world.data.config;
	return UTILITY_NETWORKS.filter(
		(network) => networkKind(network).alongStreets && networkOn(settings, network),
	);
}

/** The city's components of each network's graph, kept until its lines or the roads change. */
const CITY_COMPONENTS = new WeakMap<
	object,
	{ roads: object; regional: number | null; set: Set<number> }
>();

/**
 * The components of `network` that supply the city: the one the region's supply enters, and
 * every one with a line along a street of the city's regional road network, as a town's own
 * grid does before it joins the region's.
 */
export function cityComponents(world: World, network: UtilityNetwork): ReadonlySet<number> {
	let graph = world.utilityNetwork(network);
	let roads = world.network();
	let regionalRoad = world.regionalComponent();
	let cached = CITY_COMPONENTS.get(graph);
	if (cached !== undefined && cached.roads === roads && cached.regional === regionalRoad) {
		return cached.set;
	}
	let set = new Set<number>();
	let regional = world.regionalUtilityComponent(network);
	if (regional !== null) set.add(regional);
	let { width, height } = world.layers.transport;
	if (regionalRoad !== null) {
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				let tile = { x, y };
				if (roads.componentOf(tile) !== regionalRoad) continue;
				let component = graph.componentOf(tile);
				if (component !== null) set.add(component);
			}
		}
	}
	CITY_COMPONENTS.set(graph, { roads, regional: regionalRoad, set });
	return set;
}

/** Whether `tile` carries a line of every one of `networks` that supplies the city. */
export function isServed(
	world: World,
	tile: Point,
	networks: ReadonlyArray<UtilityNetwork>,
): boolean {
	return networks.every((network) => {
		let component = world.utilityNetwork(network).componentOf(tile);
		return component !== null && cityComponents(world, network).has(component);
	});
}

/**
 * The tiles inside the city's limits whose lines join every street network that supplies the
 * city, in row order, so a source reached from one of them feeds the city.
 */
export function servedTiles(world: World): Point[] {
	let networks = streetNetworks(world);
	let tiles: Point[] = [];
	let { width, height } = world.layers.transport;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let tile = { x, y };
			if (insideLimits(world, tile) && isServed(world, tile, networks)) tiles.push(tile);
		}
	}
	return tiles;
}

/**
 * The street networks a source of `type` on `footprint` would stand apart from: those it makes
 * or draws on whose city lines touch none of its edge. Empty for a building that
 * makes no street network's supply, or a source already joined.
 */
export function apartNetworks(world: World, type: BuildingType, footprint: Rect): UtilityNetwork[] {
	let networks = streetNetworks(world);
	let makes = networks.some((network) => {
		let production = networkKind(network).production;
		return production !== undefined && (type.capabilities[production] ?? 0) > 0;
	});
	if (!makes) return [];
	return networks.filter((network) => {
		let kind = networkKind(network);
		let uses =
			(kind.production !== undefined && (type.capabilities[kind.production] ?? 0) > 0) ||
			(kind.demand !== undefined && (type.capabilities[kind.demand] ?? 0) > 0);
		if (!uses) return false;
		let access = world.utilityNetwork(network).accessOf(footprint);
		return access === null || !cityComponents(world, network).has(access);
	});
}

/**
 * The shortest route of land tiles from the nearest tile served by all of `networks` to the
 * footprint's edge, starting on that served tile; null when none lies within
 * `MAX_CONNECTION_TILES` over open land a buried line may cross.
 */
export function connectionRoute(
	world: World,
	footprint: Rect,
	networks: ReadonlyArray<UtilityNetwork>,
): Point[] | null {
	return routeTo(world, footprint, (tile) => isServed(world, tile, networks));
}

/**
 * Whether a sewerage work on `footprint` needs a sewer laid to it: sanitation is simulated and no
 * sewer runs along its edge.
 */
export function sewerApart(world: World, type: BuildingType, footprint: Rect): boolean {
	if (!sanitationModelled(world) || !isSewerageWork(type)) return false;
	return world.utilityNetwork("sewer").accessOf(footprint) === null;
}

/**
 * The shortest route of land tiles from the nearest sewer, or the nearest street of the city's
 * road network when it has no sewer yet, to the footprint's edge; null beyond
 * `MAX_CONNECTION_TILES`.
 */
export function sewerRoute(world: World, footprint: Rect): Point[] | null {
	let sewers = world.utilityLayer("sewer");
	let roads = world.network();
	let regional = world.regionalComponent();
	return routeTo(
		world,
		footprint,
		(tile) =>
			sewers.get(tile) !== 0 ||
			(regional !== null && roads.componentOf(tile) === regional && insideLimits(world, tile)),
	);
}

/**
 * The shortest route of open land tiles from the nearest tile `isGoal` accepts to the
 * footprint's edge, starting on that tile.
 */
function routeTo(world: World, footprint: Rect, isGoal: (tile: Point) => boolean): Point[] | null {
	let { terrain } = world.layers;
	let inside = new Set([...rectTiles(footprint)].map(tileKey));
	let previous = new Map<string, Point | null>();
	let depth = new Map<string, number>();
	let queue: Point[] = [];
	let open = (tile: Point) =>
		terrain.inBounds(tile) &&
		!inside.has(tileKey(tile)) &&
		terrain.get(tile) !== TERRAIN.water &&
		world.buildingAt(tile) === undefined;
	for (let tile of rectEdgeNeighbors(footprint)) {
		if (!open(tile) || previous.has(tileKey(tile))) continue;
		previous.set(tileKey(tile), null);
		depth.set(tileKey(tile), 0);
		queue.push(tile);
	}
	for (let head = 0; head < queue.length; head++) {
		let tile = queue[head];
		if (tile === undefined) break;
		if (isGoal(tile)) return routeBack(previous, tile);
		let reached = depth.get(tileKey(tile)) ?? 0;
		if (reached >= MAX_CONNECTION_TILES) continue;
		for (let next of neighbors(tile)) {
			if (previous.has(tileKey(next)) || !open(next)) continue;
			previous.set(tileKey(next), tile);
			depth.set(tileKey(next), reached + 1);
			queue.push(next);
		}
	}
	return null;
}

/** The tiles from `tile` to the footprint's edge, following `previous` back to the edge. */
function routeBack(previous: ReadonlyMap<string, Point | null>, tile: Point): Point[] {
	let route: Point[] = [];
	for (let step: Point | null = tile; step !== null; step = previous.get(tileKey(step)) ?? null) {
		route.push(step);
	}
	return route;
}
