/**
 * The weekly peak hour on the roads: residents' commutes are spread over the districts with jobs
 * by a gravity model, regional commuters drive to and from the highway entry, and the cars are
 * assigned to the road graph with congestion, leaving each segment's peak-hour flow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { AssignmentEdge, Demand } from "../traffic";
import type { World } from "../world";

import { WEEK } from "../calendar";
import { Graph } from "../graph";
import { directionCapacity, ROAD_DESIGNS } from "../roads";
import { assign, distribute } from "../traffic";
import { districtOf, freeFlowSkims, segmentMinutes } from "../zones";

/** The share of commuters who drive. */
export const CAR_SHARE = 0.6;

/** The share of a day's commutes made in the busiest hour of the morning. */
export const PEAK_HOUR_SHARE = 0.25;

/** How fast willingness to commute falls with each minute of travel, in the gravity model. */
export const COMMUTE_DETERRENCE = 0.08;

/** Assigns the peak hour once a week. */
export const traffic: System = {
	name: "traffic",
	interval: WEEK,
	owns: ["roads.segments.*.flow"],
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
 * jobs they fill, each spread over districts by where people live and where jobs are.
 */
export function assignPeakHour(world: World) {
	let skims = freeFlowSkims(world);
	let count = skims.districts.length;
	let homes = Array.from({ length: count }, () => 0);
	let jobs = Array.from({ length: count }, () => 0);
	for (let building of world.buildings()) {
		let district = districtOf(world, building);
		homes[district] = (homes[district] ?? 0) + building.residents;
		jobs[district] = (jobs[district] ?? 0) + building.workers;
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

	let demand: Demand[] = [];
	let drive = (origin: string | null, destination: string | null, commutes: number) => {
		let cars = commutes * CAR_SHARE * PEAK_HOUR_SHARE;
		if (origin === null || destination === null || origin === destination || cars <= 0) return;
		demand.push({ origin, destination, trips: cars });
	};
	for (let from of skims.districts) {
		for (let to of skims.districts) drive(from.node, to.node, trips[from.index]?.[to.index] ?? 0);
	}
	let entry = regionalEntry(world);
	for (let district of skims.districts) {
		drive(district.node, entry, (homeShare[district.index] ?? 0) * outbound);
		drive(entry, district.node, (jobShare[district.index] ?? 0) * inbound);
	}

	let segments = Object.values(world.data.roads.segments);
	let edges: AssignmentEdge[] = segments.map((segment) => {
		let design = ROAD_DESIGNS[segment.design];
		return {
			id: segment.id,
			from: segment.from,
			to: segment.to,
			freeFlowMinutes: segmentMinutes(world, segment),
			capacity: design === undefined ? 0 : directionCapacity(design),
		};
	});
	let graph = Graph.from(Object.keys(world.data.roads.nodes), edges);
	let { flows } = assign(graph, demand);
	for (let segment of segments) {
		let [forward, back] = flows.get(segment.id) ?? [0, 0];
		let flow = Math.round(Math.max(forward, back));
		if (flow === segment.flow) continue;
		segment.flow = flow;
		world.touchRoadSegment(segment);
	}
}

/** The road node on the regional highway's connection tile, where commuters enter and leave. */
function regionalEntry(world: World): string | null {
	let connection = world.data.connections.find((candidate) => candidate.kind === "road");
	if (connection === undefined) return null;
	let { x, y } = connection.tile;
	let node = Object.values(world.data.roads.nodes).find((road) => road.x === x && road.y === y);
	return node?.id ?? null;
}
