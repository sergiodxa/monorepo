/**
 * The weekly peak hour on the roads: residents' commutes are spread over the districts with jobs
 * by a gravity model, driven in cars, and assigned to the road graph with congestion, leaving
 * each segment's peak-hour flow for travel times, road wear and the congestion overlay.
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
 * morning peak. Residents produce commutes in proportion to where they live, matched to the jobs
 * filled in each district, so the city's trips equal its employed workers.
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
	let commuters = jobs.reduce((sum, value) => sum + value, 0);
	let productions = homes.map((value) => (residents > 0 ? (value / residents) * commuters : 0));
	let trips = distribute(productions, jobs, skims.minutes, COMMUTE_DETERRENCE, true);

	let demand: Demand[] = [];
	for (let from of skims.districts) {
		for (let to of skims.districts) {
			let cars = (trips[from.index]?.[to.index] ?? 0) * CAR_SHARE * PEAK_HOUR_SHARE;
			if (from.index === to.index || from.node === null || to.node === null || cars <= 0) continue;
			demand.push({ origin: from.node, destination: to.node, trips: cars });
		}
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
