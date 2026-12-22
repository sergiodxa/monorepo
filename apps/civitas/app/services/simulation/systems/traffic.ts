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
import type { Building } from "../types";
import type { World } from "../world";

import { WEEK } from "../calendar";
import { rectEdgeNeighbors, tileKey } from "../geometry";
import { compareIds } from "../graph";
import { assignOrigins, indexedNetwork } from "../road-assignment";
import { potholesOf } from "../road-wear";
import { directionCapacity, ROAD_DESIGNS } from "../roads";
import { distribute } from "../traffic";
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
	let trips = distributeAmong(productions, attractions, skims.minutes);

	let segments = Object.values(world.data.roads.segments);
	let ids = Object.keys(world.data.roads.nodes).sort(compareIds);
	let indexOf = new Map(ids.map((id, index) => [id, index]));
	let network = indexedNetwork(
		ids.length,
		segments.map((segment) => {
			let design = ROAD_DESIGNS[segment.design];
			return {
				from: indexOf.get(segment.from) ?? 0,
				to: indexOf.get(segment.to) ?? 0,
				freeFlow: segmentMinutes(world, segment),
				capacity:
					design === undefined
						? 0
						: directionCapacity(design, 1 - potholesOf(world, segment).capacityLoss),
			};
		}),
	);
	let entry = regionalEntry(world);
	let sink = entry === null ? -1 : (indexOf.get(entry) ?? -1);
	let hour = CAR_SHARE * PEAK_HOUR_SHARE;
	let pulls = jobNodes.map((nodes) => {
		let weight = sumOf(nodes);
		return weight <= 0
			? []
			: [...nodes].flatMap(([node, pull]) => {
					let index = indexOf.get(node);
					return index === undefined ? [] : [[index, pull / weight] as const];
				});
	});
	let none = new Float64Array(count);
	let rows = homeNodes.map((nodes, district) => {
		let weight = sumOf(nodes);
		if (weight <= 0 || trips[district] === undefined) return none;
		let row = new Float64Array(count);
		for (let to = 0; to < count; to++) {
			row[to] = ((trips[district]?.[to] ?? 0) * hour) / weight;
		}
		return row;
	});
	let origins = new Map<number, { rows: Array<readonly [number, number]>; toSink: number }>();
	let originAt = (index: number) => {
		let origin = origins.get(index) ?? { rows: [], toSink: 0 };
		origins.set(index, origin);
		return origin;
	};
	for (let [district, nodes] of homeNodes.entries()) {
		let weight = sumOf(nodes);
		if (weight <= 0) continue;
		let outboundShare = (homeShare[district] ?? 0) * outbound * hour;
		for (let [node, residents] of nodes) {
			let index = indexOf.get(node);
			if (index === undefined) continue;
			let origin = originAt(index);
			origin.rows.push([district, residents]);
			if (sink >= 0) origin.toSink += (outboundShare * residents) / weight;
		}
	}
	let demandRows = [...rows];
	if (sink >= 0) {
		demandRows.push(Float64Array.from(jobShare, (share) => share * inbound * hour));
		originAt(sink).rows.push([count, 1]);
	}
	let flows = assignOrigins(network, {
		rows: demandRows,
		pulls,
		sink,
		origins: [...origins].sort(([a], [b]) => a - b).map(([node, origin]) => ({ node, ...origin })),
	});
	let peakKm = 0;
	for (let [index, segment] of segments.entries()) {
		let forward = flows.forward[index] ?? 0;
		let back = flows.back[index] ?? 0;
		peakKm += (forward + back) * (segmentMeters(world, segment) / 1000);
		let flow = Math.round(Math.max(forward, back));
		if (flow === segment.flow) continue;
		segment.flow = flow;
		world.touchRoadSegment(segment);
	}
	world.data.stats.commuteCarKm = (peakKm / PEAK_HOUR_SHARE) * 2 * COMMUTING_DAYS_PER_MONTH;
}

/**
 * Commutes between districts by the doubly constrained gravity model, worked out among the
 * districts with homes or jobs alone, so a map's empty districts cost nothing; the rows of the
 * others stay undefined and the columns zero, as the full model leaves them.
 */
function distributeAmong(
	productions: ReadonlyArray<number>,
	attractions: ReadonlyArray<number>,
	minutes: ReadonlyArray<ReadonlyArray<number>>,
): Array<number[] | undefined> {
	let active = productions.flatMap((production, index) =>
		production > 0 || (attractions[index] ?? 0) > 0 ? [index] : [],
	);
	let compact = distribute(
		active.map((index) => productions[index] ?? 0),
		active.map((index) => attractions[index] ?? 0),
		active.map((from) => active.map((to) => minutes[from]?.[to] ?? Infinity)),
		COMMUTE_DETERRENCE,
		true,
	);
	let trips: Array<number[] | undefined> = [];
	active.forEach((from, row) => {
		let full = Array.from({ length: productions.length }, () => 0);
		active.forEach((to, column) => {
			full[to] = compact[row]?.[column] ?? 0;
		});
		trips[from] = full;
	});
	return trips;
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
