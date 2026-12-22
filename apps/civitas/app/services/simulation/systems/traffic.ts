/**
 * The weekly peak hour on the roads: residents' commutes are spread over the districts with jobs
 * by a gravity model, regional commuters drive to and from the highway entry, and the cars are
 * assigned to the road graph with congestion, leaving each segment's peak-hour flow and the
 * month's commuting car-km.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../geometry";
import type { System } from "../system";
import type { AssignmentEdge, Demand } from "../traffic";
import type { Building } from "../types";
import type { World } from "../world";

import { WEEK } from "../calendar";
import { rectEdgeNeighbors, tileKey } from "../geometry";
import { compareIds, Graph } from "../graph";
import { potholesOf } from "../road-wear";
import { directionCapacity, ROAD_DESIGNS } from "../roads";
import { assign, distribute } from "../traffic";
import { districtOf, freeFlowSkims, segmentMeters, segmentMinutes } from "../zones";

/** The share of commuters who drive. */
export const CAR_SHARE = 0.6;

/** The share of a day's commutes made in the busiest hour of the morning. */
export const PEAK_HOUR_SHARE = 0.25;

/** How fast willingness to commute falls with each minute of travel, in the gravity model. */
export const COMMUTE_DETERRENCE = 0.08;

/** Working days in a month, each with a commute out and back. */
export const COMMUTING_DAYS_PER_MONTH = 22;

/** Assigns the peak hour once a week. */
export const traffic: System = {
	name: "traffic",
	interval: WEEK,
	owns: ["roads.segments.*.flow", "stats.commuteCarKm"],
	phases: {
		/** Spreads commutes, assigns them and stores each segment's busier direction. */
		allocate(ctx) {
			assignPeakHour(ctx.world);
		},
	},
};

/**
 * Sets every segment's flow to the passenger-car units an hour of its busier direction in the
 * morning peak. Residents who work in the city are matched to its jobs by district; residents who
 * work in the region drive from home to the highway entry, and inbound commuters from it to the
 * jobs they fill. Every trip starts and ends at the road junction beside its building, split
 * within a district by each building's residents or workers, so a town's own streets carry them.
 */
export function assignPeakHour(world: World) {
	let skims = freeFlowSkims(world);
	let count = skims.districts.length;
	let homes = Array.from({ length: count }, () => 0);
	let jobs = Array.from({ length: count }, () => 0);
	let homeNodes = Array.from({ length: count }, () => new Map<string, number>());
	let jobNodes = Array.from({ length: count }, () => new Map<string, number>());
	let nodeAt = new Map(
		Object.values(world.data.roads.nodes).map((node) => [tileKey(node), node.id]),
	);
	for (let building of world.buildings()) {
		let district = districtOf(world, building);
		homes[district] = (homes[district] ?? 0) + building.residents;
		jobs[district] = (jobs[district] ?? 0) + building.workers;
		let node = frontageNode(world, building, nodeAt) ?? skims.districts[district]?.node ?? null;
		if (node === null) continue;
		addTo(homeNodes[district], node, building.residents);
		addTo(jobNodes[district], node, building.workers);
	}
	let residents = homes.reduce((sum, value) => sum + value, 0);
	let filled = jobs.reduce((sum, value) => sum + value, 0);
	let { commuters: outbound, inboundCommuters: inbound } = world.data.stats;
	let local = Math.max(0, filled - inbound);
	let homeShare = homes.map((value) => (residents > 0 ? value / residents : 0));
	let jobShare = jobs.map((value) => (filled > 0 ? value / filled : 0));
	let productions = homeShare.map((share) => share * local);
	let attractions = jobShare.map((share) => share * local);
	let trips = distribute(productions, attractions, skims.minutes, COMMUTE_DETERRENCE, true);

	let cars = new Map<string, Map<string, number>>();
	let drive = (
		origins: ReadonlyMap<string, number>,
		destinations: ReadonlyMap<string, number>,
		commutes: number,
	) => {
		let total = commutes * CAR_SHARE * PEAK_HOUR_SHARE;
		let fromWeight = sumOf(origins);
		let toWeight = sumOf(destinations);
		if (total <= 0 || fromWeight <= 0 || toWeight <= 0) return;
		for (let [origin, from] of origins) {
			for (let [destination, to] of destinations) {
				if (origin === destination) continue;
				let row = cars.get(origin) ?? new Map<string, number>();
				cars.set(origin, row);
				let share = total * (from / fromWeight) * (to / toWeight);
				row.set(destination, (row.get(destination) ?? 0) + share);
			}
		}
	};
	for (let from of skims.districts) {
		for (let to of skims.districts) {
			let commutes = trips[from.index]?.[to.index] ?? 0;
			drive(homeNodes[from.index] ?? new Map(), jobNodes[to.index] ?? new Map(), commutes);
		}
	}
	let entry = regionalEntry(world);
	let gateway = new Map(entry === null ? [] : [[entry, 1]]);
	for (let district of skims.districts) {
		let index = district.index;
		drive(homeNodes[index] ?? new Map(), gateway, (homeShare[index] ?? 0) * outbound);
		drive(gateway, jobNodes[index] ?? new Map(), (jobShare[index] ?? 0) * inbound);
	}
	let demand: Demand[] = [];
	for (let [origin, row] of cars) {
		for (let [destination, trips] of row) demand.push({ origin, destination, trips });
	}

	let segments = Object.values(world.data.roads.segments);
	let edges: AssignmentEdge[] = segments.map((segment) => {
		let design = ROAD_DESIGNS[segment.design];
		return {
			id: segment.id,
			from: segment.from,
			to: segment.to,
			freeFlowMinutes: segmentMinutes(world, segment),
			capacity:
				design === undefined
					? 0
					: directionCapacity(design, 1 - potholesOf(world, segment).capacityLoss),
		};
	});
	let graph = Graph.from(Object.keys(world.data.roads.nodes), edges);
	let { flows } = assign(graph, demand);
	let peakKm = 0;
	for (let segment of segments) {
		let [forward, back] = flows.get(segment.id) ?? [0, 0];
		peakKm += (forward + back) * (segmentMeters(world, segment) / 1000);
		let flow = Math.round(Math.max(forward, back));
		if (flow === segment.flow) continue;
		segment.flow = flow;
		world.touchRoadSegment(segment);
	}
	world.data.stats.commuteCarKm = (peakKm / PEAK_HOUR_SHARE) * 2 * COMMUTING_DAYS_PER_MONTH;
}

/** The road node on the regional highway's connection tile, where commuters enter and leave. */
function regionalEntry(world: World): string | null {
	let connection = world.data.connections.find((candidate) => candidate.kind === "road");
	if (connection === undefined) return null;
	let { x, y } = connection.tile;
	let node = Object.values(world.data.roads.nodes).find((road) => road.x === x && road.y === y);
	return node?.id ?? null;
}

/**
 * The road node a building's trips use: on the lowest-id segment beside its footprint, the end
 * nearer the building, or the node itself when one lies beside it. Null with no road beside it.
 */
function frontageNode(
	world: World,
	building: Building,
	nodeAt: ReadonlyMap<string, string>,
): string | null {
	let network = world.network();
	let roads = world.data.roads;
	let best: { segment: string; tile: Point } | null = null;
	for (let tile of rectEdgeNeighbors(building)) {
		let node = nodeAt.get(tileKey(tile));
		if (node !== undefined) return node;
		for (let segment of network.segmentsAt(tile)) {
			if (best === null || compareIds(segment, best.segment) < 0) best = { segment, tile };
		}
	}
	if (best === null) return null;
	let segment = roads.segments[best.segment];
	if (segment === undefined) return null;
	let distance = (id: string) => {
		let node = roads.nodes[id];
		if (node === undefined) return Infinity;
		return Math.abs(node.x - (best?.tile.x ?? 0)) + Math.abs(node.y - (best?.tile.y ?? 0));
	};
	return distance(segment.from) <= distance(segment.to) ? segment.from : segment.to;
}

/** Adds `amount` to a node's weight; a building with no residents or workers adds none. */
function addTo(weights: Map<string, number> | undefined, node: string, amount: number) {
	if (weights === undefined || amount <= 0) return;
	weights.set(node, (weights.get(node) ?? 0) + amount);
}

/** The sum of a map's values. */
function sumOf(weights: ReadonlyMap<string, number>): number {
	let total = 0;
	for (let value of weights.values()) total += value;
	return total;
}
