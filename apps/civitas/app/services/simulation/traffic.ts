/**
 * The stages of the travel model as pure functions: where trips go (gravity), how they travel
 * (logit mode choice), how roads slow as they fill (BPR delay) and which routes they take
 * (successive averages). The weekly traffic system strings them together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Graph, GraphEdge } from "./graph";

/** The share of free-flow time a road loses at capacity in the BPR curve (0.15 is the standard). */
export const BPR_ALPHA = 0.15;

/** How sharply delay rises past capacity in the BPR curve (4 is the standard). */
export const BPR_BETA = 4;

/**
 * Rounds of successive averages per assignment. A fixed count bounds the work and makes the
 * result exact to reproduce; the reported gap says how far from equilibrium it stopped.
 */
export const ASSIGNMENT_ITERATIONS = 4;

/** Balancing rounds for trips constrained at both ends. */
export const DISTRIBUTION_ITERATIONS = 10;

/** A road link as the assignment sees it, one capacity and free-flow time per direction. */
export interface AssignmentEdge extends GraphEdge {
	freeFlowMinutes: number;
	/** Passenger-car units an hour in each direction. */
	capacity: number;
	/** Extra perceived minutes per crossing, such as a toll divided by the value of time. */
	penaltyMinutes?: number;
}

/** Trips from one node to another in the assigned hour, in passenger-car units. */
export interface Demand {
	origin: string;
	destination: string;
	trips: number;
}

/** Flow on each edge, `[from → to, to → from]`. */
export type DirectedFlows = Map<string, [number, number]>;

/** What one assignment produced. */
export interface Assignment {
	flows: DirectedFlows;
	/** Congested minutes per edge and direction, after the last round. */
	minutes: Map<string, [number, number]>;
	/** Least congested minutes from each origin to each of its destinations. */
	skims: Map<string, Map<string, number>>;
	/** Trips whose destination no route reaches. */
	unassigned: number;
	/** How far above the shortest routes the assigned trips travel, as a share; 0 is equilibrium. */
	gap: number;
}

/** BPR coefficients, so experiments may vary them. */
export interface DelayCurve {
	alpha: number;
	beta: number;
	/** Extra free-flow time per unit of traffic past capacity, which then replaces the curve; 0 or absent keeps it. */
	slope?: number;
}

/** Congested minutes on a link carrying `flow` against `capacity`. */
export function bprMinutes(
	freeFlow: number,
	flow: number,
	capacity: number,
	curve: DelayCurve = { alpha: BPR_ALPHA, beta: BPR_BETA },
): number {
	if (capacity <= 0) return flow > 0 ? Infinity : freeFlow;
	return freeFlow * delayFactor(flow / capacity, curve.alpha, curve.beta, curve.slope ?? 0);
}

/**
 * Congested over free-flow time at `ratio` of capacity: the BPR curve, or past capacity with a
 * `slope` above 0, a queue whose time grows by `slope` free times per unit of excess.
 */
export function delayFactor(ratio: number, alpha: number, beta: number, slope: number): number {
	if (slope > 0 && ratio > 1) return 1 + alpha + slope * (ratio - 1);
	return 1 + alpha * ratio ** beta;
}

/**
 * Routes demand by successive averages: each round loads every trip on its shortest route at the
 * current congested times, and blends that load into the flows with weight 1 / round. Every run
 * starts from free flow, so its result depends only on the network and the demand.
 */
export function assign(
	graph: Graph<AssignmentEdge>,
	demand: ReadonlyArray<Demand>,
	iterations = ASSIGNMENT_ITERATIONS,
	curve: DelayCurve = { alpha: BPR_ALPHA, beta: BPR_BETA },
): Assignment {
	let byOrigin = groupByOrigin(demand);
	let flows: DirectedFlows = new Map();
	for (let edge of graph.edges()) flows.set(edge.id, [0, 0]);
	let minutes = congestedMinutes(graph, flows, curve);
	for (let round = 1; round <= iterations; round++) {
		let load = loadShortestRoutes(graph, byOrigin, minutes);
		let weight = 1 / round;
		for (let [id, current] of flows) {
			let added = load.flows.get(id) ?? [0, 0];
			flows.set(id, [
				current[0] + weight * (added[0] - current[0]),
				current[1] + weight * (added[1] - current[1]),
			]);
		}
		minutes = congestedMinutes(graph, flows, curve);
	}
	let final = loadShortestRoutes(graph, byOrigin, minutes);
	let travelled = 0;
	for (let [id, flow] of flows) {
		let time = minutes.get(id) ?? [0, 0];
		travelled += flow[0] * time[0] + flow[1] * time[1];
	}
	let shortest = 0;
	for (let [origin, trips] of byOrigin) {
		let skim = final.skims.get(origin);
		for (let [destination, count] of trips) shortest += count * (skim?.get(destination) ?? 0);
	}
	return {
		flows,
		minutes,
		skims: final.skims,
		unassigned: final.unassigned,
		gap: travelled > 0 ? Math.max(0, (travelled - shortest) / travelled) : 0,
	};
}

/** Demand grouped by origin and destination, both in creation order, with duplicates summed. */
function groupByOrigin(demand: ReadonlyArray<Demand>): Map<string, Map<string, number>> {
	let grouped = new Map<string, Map<string, number>>();
	for (let item of demand) {
		if (item.trips <= 0) continue;
		let row = grouped.get(item.origin) ?? new Map<string, number>();
		row.set(item.destination, (row.get(item.destination) ?? 0) + item.trips);
		grouped.set(item.origin, row);
	}
	return grouped;
}

/** Each edge's congested minutes in both directions under `flows`, penalties included. */
function congestedMinutes(
	graph: Graph<AssignmentEdge>,
	flows: DirectedFlows,
	curve: DelayCurve,
): Map<string, [number, number]> {
	let minutes = new Map<string, [number, number]>();
	for (let edge of graph.edges()) {
		let flow = flows.get(edge.id) ?? [0, 0];
		let penalty = edge.penaltyMinutes ?? 0;
		minutes.set(edge.id, [
			bprMinutes(edge.freeFlowMinutes, flow[0], edge.capacity, curve) + penalty,
			bprMinutes(edge.freeFlowMinutes, flow[1], edge.capacity, curve) + penalty,
		]);
	}
	return minutes;
}

/** All-or-nothing: every trip on its least-cost route at fixed times, with the costs found. */
function loadShortestRoutes(
	graph: Graph<AssignmentEdge>,
	byOrigin: Map<string, Map<string, number>>,
	minutes: Map<string, [number, number]>,
): { flows: DirectedFlows; skims: Map<string, Map<string, number>>; unassigned: number } {
	let flows: DirectedFlows = new Map();
	let skims = new Map<string, Map<string, number>>();
	let unassigned = 0;
	let cost = (edge: AssignmentEdge, from: string) => {
		let time = minutes.get(edge.id) ?? [Infinity, Infinity];
		return from === edge.from ? time[0] : time[1];
	};
	for (let [origin, trips] of byOrigin) {
		let paths = graph.shortestPaths(origin, cost, new Set(trips.keys()));
		let skim = new Map<string, number>();
		for (let [destination, count] of trips) {
			let distance = paths.distance.get(destination);
			if (distance === undefined) {
				unassigned += count;
				continue;
			}
			skim.set(destination, distance);
			let node = destination;
			while (node !== origin) {
				let id = paths.via.get(node);
				let edge = id === undefined ? undefined : graph.edge(id);
				if (edge === undefined) break;
				let forward = edge.to === node && edge.from !== node;
				let flow = flows.get(edge.id) ?? [0, 0];
				if (forward) flow[0] += count;
				else flow[1] += count;
				flows.set(edge.id, flow);
				node = forward ? edge.from : edge.to;
			}
		}
		skims.set(origin, skim);
	}
	return { flows, skims, unassigned };
}

/**
 * Trips between zones by a gravity model: each origin's productions go to destinations in
 * proportion to their attractions times `exp(−beta × cost)`. Doubly constrained trips are then
 * balanced so arrivals match attractions, as commutes must match filled jobs.
 *
 * @param cost Generalised cost from each origin to each destination; Infinity is unreachable.
 * @returns Trips per origin and destination, in the order given.
 */
export function distribute(
	productions: ReadonlyArray<number>,
	attractions: ReadonlyArray<number>,
	cost: ReadonlyArray<ReadonlyArray<number>>,
	beta: number,
	doubly = false,
	iterations = DISTRIBUTION_ITERATIONS,
): number[][] {
	let weights = productions.map((_, i) =>
		attractions.map((attraction, j) => {
			let c = cost[i]?.[j] ?? Infinity;
			return Number.isFinite(c) ? attraction * Math.exp(-beta * c) : 0;
		}),
	);
	let trips = weights.map((row, i) => scaleTo(row, productions[i] ?? 0));
	if (!doubly) return trips;
	for (let round = 0; round < iterations; round++) {
		for (let j = 0; j < attractions.length; j++) {
			let arriving = trips.reduce((sum, row) => sum + (row[j] ?? 0), 0);
			let factor = arriving > 0 ? (attractions[j] ?? 0) / arriving : 0;
			for (let row of trips) row[j] = (row[j] ?? 0) * factor;
		}
		trips = trips.map((row, i) => scaleTo(row, productions[i] ?? 0));
	}
	return trips;
}

/** `row` scaled to sum to `total`; a row of zeros stays zeros, since no destination is reachable. */
function scaleTo(row: number[], total: number): number[] {
	let sum = row.reduce((a, b) => a + b, 0);
	return sum > 0 ? row.map((value) => (value * total) / sum) : row.map(() => 0);
}

/** How a group of travellers splits between modes, and what the choice is worth to them. */
export interface ModeChoice {
	shares: number[];
	/**
	 * The expected least cost over all modes (the log-sum), in the costs' unit. It falls when any
	 * mode improves, which is how a new bus line lowers a district's travel cost.
	 */
	composite: number;
}

/**
 * Multinomial logit over generalised costs: a mode's share is `exp(−scale × cost)` over the sum.
 * Unavailable modes take Infinity and get no share; with none available the composite is Infinity.
 */
export function chooseMode(costs: ReadonlyArray<number>, scale: number): ModeChoice {
	let finite = costs.filter((cost) => Number.isFinite(cost));
	if (finite.length === 0) return { shares: costs.map(() => 0), composite: Infinity };
	let least = Math.min(...finite);
	let weights = costs.map((cost) =>
		Number.isFinite(cost) ? Math.exp(-scale * (cost - least)) : 0,
	);
	let total = weights.reduce((a, b) => a + b, 0);
	return {
		shares: weights.map((weight) => weight / total),
		composite: least - Math.log(total) / scale,
	};
}
