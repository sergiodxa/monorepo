/**
 * A large city's peak hour, assigned over a week a share at a time. Each district's far trips
 * leave from one junction on its main road, its homes reach that junction by their own shortest
 * streets, and trips within the district route exactly, so a metropolis fits the hourly budget.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EdgeFlows, IndexedNetwork, Tree } from "./road-assignment";
import type { TrafficRun } from "./types";

import {
	congested,
	indexedNetwork,
	loadOrigin,
	routeLength,
	shortestTree,
} from "./road-assignment";
import { chainsOf } from "./road-chains";
import { DISTRIBUTION_ITERATIONS } from "./traffic";

/** Residents from which a city's peak hour is assigned by junction over the week. */
export const JUNCTION_ABOVE = 20_000;

/** Residents below which a city assigned by junction goes back to the exact weekly assignment. */
export const EXACT_BELOW = 15_000;

/** Averaging rounds a week of junction assignment routes every district. */
export const JUNCTION_ROUNDS = 1;

/** The least weight a round's load gets in the flows, so they keep following the city. */
export const JUNCTION_WEIGHT = 0.2;

/** The most nodes a trip within a district searches before it leaves by the junction instead. */
export const LOCAL_SEARCH_NODES = 500;

/** One district in this many has a home routed on its own each round, to measure far trips. */
export const SAMPLE_EVERY = 8;

/** Spreads the sampled homes evenly over shares from district to district and round to round. */
const GOLDEN_RATIO = (Math.sqrt(5) - 1) / 2;

/** What the hour's routing reads from the city as it stands: its district travel minutes. */
export interface RunContext {
	minutes: ReadonlyArray<ReadonlyArray<number>>;
	beta: number;
	/** The share of each district's drivers to each other who stay in the car; null keeps all. */
	drivers?: (from: number) => ArrayLike<number> | null;
}

/** One home node of a district: its share of the district's trips and its trips to the entry. */
interface Home {
	node: number;
	share: number;
	toSink: number;
}

/** A unit of routing: one district's homes, or the regional entry's inbound trips (`-1`). */
interface Group {
	district: number;
	homes: Home[];
}

/** A run's working arrays, rebuilt from the run alone, so a loaded game routes the same. */
interface Prepared {
	network: IndexedNetwork;
	groups: Group[];
	pulls: Array<Array<readonly [node: number, share: number]>>;
	tree: Tree;
	/** The round `minutes` were worked out for, or -1. */
	round: number;
	minutes: EdgeFlows;
	load: EdgeFlows;
	/** Trips within the district under way that its junction carries, by job node. */
	spill: Float64Array;
}

const PREPARED = new WeakMap<TrafficRun, Prepared>();

/**
 * Each district's weight as a destination in the doubly constrained gravity model, so that its
 * trips from district `i` are `columns[j] × exp(−beta × minutes[i][j])` scaled to `i`'s total.
 * Districts without homes or jobs take no part and weigh nothing.
 */
export function gravityColumns(
	productions: ReadonlyArray<number>,
	attractions: ReadonlyArray<number>,
	minutes: ReadonlyArray<ReadonlyArray<number>>,
	beta: number,
): number[] {
	let active = productions.flatMap((production, index) =>
		production > 0 || (attractions[index] ?? 0) > 0 ? [index] : [],
	);
	let size = active.length;
	let factor = new Float64Array(size).fill(1);
	let trips = new Float64Array(size * size);
	for (let row = 0; row < size; row++) {
		let from = active[row] ?? 0;
		let costs = minutes[from];
		for (let column = 0; column < size; column++) {
			let to = active[column] ?? 0;
			trips[row * size + column] = weightOf(attractions[to] ?? 0, costs?.[to], beta);
		}
		scaleRow(trips, row, size, productions[from] ?? 0);
	}
	let arriving = new Float64Array(size);
	let change = new Float64Array(size);
	for (let round = 0; round < DISTRIBUTION_ITERATIONS; round++) {
		arriving.fill(0);
		for (let row = 0; row < size; row++) {
			let offset = row * size;
			for (let column = 0; column < size; column++) {
				arriving[column] = (arriving[column] ?? 0) + (trips[offset + column] ?? 0);
			}
		}
		for (let column = 0; column < size; column++) {
			let sum = arriving[column] ?? 0;
			change[column] = sum > 0 ? (attractions[active[column] ?? 0] ?? 0) / sum : 0;
			factor[column] = (factor[column] ?? 0) * (change[column] ?? 0);
		}
		for (let row = 0; row < size; row++) {
			let offset = row * size;
			for (let column = 0; column < size; column++) {
				trips[offset + column] = (trips[offset + column] ?? 0) * (change[column] ?? 0);
			}
			scaleRow(trips, row, size, productions[active[row] ?? 0] ?? 0);
		}
	}
	let columns = productions.map(() => 0);
	active.forEach((district, column) => {
		columns[district] = (attractions[district] ?? 0) * (factor[column] ?? 0);
	});
	return columns;
}

/** Scales one row of a square matrix to sum to `total`, or to zeros when it sums to nothing. */
function scaleRow(matrix: Float64Array, row: number, size: number, total: number) {
	let offset = row * size;
	let sum = 0;
	for (let column = 0; column < size; column++) sum += matrix[offset + column] ?? 0;
	for (let column = 0; column < size; column++) {
		matrix[offset + column] = sum > 0 ? ((matrix[offset + column] ?? 0) * total) / sum : 0;
	}
}

/** A destination's gravity weight at `minutes`; an unreachable one draws nothing. */
function weightOf(weight: number, minutes: number | undefined, beta: number): number {
	let cost = minutes ?? Infinity;
	return Number.isFinite(cost) ? weight * Math.exp(-beta * cost) : 0;
}

/** `row` scaled to sum to `total`, or zeros when nothing in it is reachable. */
function scaled(row: number[], total: number): number[] {
	let sum = row.reduce((a, b) => a + b, 0);
	return sum > 0 ? row.map((value) => (value * total) / sum) : row.map(() => 0);
}

/** The units a round of `run` routes: its home districts in order, then the regional entry. */
export function runUnits(run: TrafficRun): number {
	return prepared(run).groups.length * JUNCTION_ROUNDS;
}

/**
 * Routes `run`'s units up to `target`, closing every round it completes; the load of a round
 * under way is kept in the run, so a saved game resumes it exactly.
 */
export function advanceRun(run: TrafficRun, target: number, context: RunContext) {
	let work = prepared(run);
	let size = work.groups.length;
	let end = Math.min(target, size * JUNCTION_ROUNDS);
	if (run.done >= end) return;
	while (run.done < end) {
		let round = Math.floor(run.done / size);
		if (work.round !== round) {
			work.minutes = congested(work.network, flowsOf(run));
			work.round = round;
		}
		let index = run.done % size;
		let group = work.groups[index];
		if (group !== undefined) routeGroup(run, work, group, context, index % SAMPLE_EVERY === 0);
		run.done += 1;
		if (run.done % size === 0) closeRound(run, work);
	}
	keepLoad(run, work.load);
}

/** Copies the round's load under way into the run, in place once it has the right length. */
function keepLoad(run: TrafficRun, load: EdgeFlows) {
	let edges = load.forward.length;
	if (run.load.length !== edges * 2) run.load = Array.from({ length: edges * 2 }, () => 0);
	for (let edge = 0; edge < edges; edge++) {
		run.load[edge] = load.forward[edge] ?? 0;
		run.load[edges + edge] = load.back[edge] ?? 0;
	}
}

/** Blends a finished round's load into the flows and starts the next round from nothing. */
function closeRound(run: TrafficRun, work: Prepared) {
	let weight = Math.max(1 / (run.rounds + 1), JUNCTION_WEIGHT);
	let edges = run.segments.length;
	for (let edge = 0; edge < edges; edge++) {
		let forward = run.flows[edge] ?? 0;
		let back = run.flows[edges + edge] ?? 0;
		run.flows[edge] = forward + weight * ((work.load.forward[edge] ?? 0) - forward);
		run.flows[edges + edge] = back + weight * ((work.load.back[edge] ?? 0) - back);
	}
	run.rounds += 1;
	let [whole = 0, far = 0, own = 0, fromJunction = 0] = run.driven;
	let [ownSoFar = 0, junctionSoFar = 0] = run.samples;
	run.samples = [
		ownSoFar + weight * (own - ownSoFar),
		junctionSoFar + weight * (fromJunction - junctionSoFar),
	];
	let [measured = 0, counted = 0] = run.samples;
	run.drove = whole + far * (counted > 0 ? measured / counted : 1);
	run.driven = [0, 0, 0, 0];
	work.load.forward.fill(0);
	work.load.back.fill(0);
	work.round = -1;
}

/** The run's flows as typed arrays by direction. */
function flowsOf(run: TrafficRun): EdgeFlows {
	let edges = run.segments.length;
	return {
		forward: Float64Array.from(run.flows.slice(0, edges)),
		back: Float64Array.from(run.flows.slice(edges)),
	};
}

/** The working arrays of `run`, built once per run object. */
function prepared(run: TrafficRun): Prepared {
	let existing = PREPARED.get(run);
	if (existing !== undefined) return existing;
	let edges = run.segments.length;
	let network = indexedNetwork(
		run.nodes,
		run.segments.map((_, edge) => ({
			from: run.links[edge * 5] ?? 0,
			to: run.links[edge * 5 + 1] ?? 0,
			freeFlow: run.links[edge * 5 + 2] ?? Infinity,
			capacity: run.links[edge * 5 + 3] ?? 0,
			meters: run.links[edge * 5 + 4] ?? 0,
		})),
	);
	network.chains = chainsOf(network, [...run.junctions, run.sink]);
	network.queueSlope = run.queueSlope ?? 0;
	let work: Prepared = {
		network,
		groups: groupsOf(run),
		pulls: pullsOf(run),
		tree: shortestTree(run.nodes),
		spill: new Float64Array(run.nodes),
		round: -1,
		minutes: { forward: new Float64Array(edges), back: new Float64Array(edges) },
		load: {
			forward: Float64Array.from(run.load.slice(0, edges)),
			back: Float64Array.from(run.load.slice(edges)),
		},
	};
	PREPARED.set(run, work);
	return work;
}

/** The run's home districts in order, each with its homes, then the entry's inbound trips. */
function groupsOf(run: TrafficRun): Group[] {
	let groups: Group[] = [];
	for (let index = 0; index + 3 < run.homes.length; index += 4) {
		let district = run.homes[index] ?? 0;
		let home = {
			node: run.homes[index + 1] ?? 0,
			share: run.homes[index + 2] ?? 0,
			toSink: run.homes[index + 3] ?? 0,
		};
		let last = groups.at(-1);
		if (last?.district === district) last.homes.push(home);
		else groups.push({ district, homes: [home] });
	}
	if (run.sink >= 0 && run.inbound.some((trips) => trips > 0)) {
		groups.push({ district: -1, homes: [] });
	}
	return groups;
}

/** Each district's job nodes and the share of its trips each draws. */
function pullsOf(run: TrafficRun): Array<Array<readonly [node: number, share: number]>> {
	let pulls: Array<Array<readonly [number, number]>> = run.columns.map(() => []);
	for (let index = 0; index + 2 < run.pulls.length; index += 3) {
		pulls[run.pulls[index] ?? 0]?.push([run.pulls[index + 1] ?? 0, run.pulls[index + 2] ?? 0]);
	}
	return pulls;
}

/**
 * Routes one unit and adds the vehicle-metres its trips drive to the round's; a `sampled`
 * district also measures one home's far trips over its own routes.
 */
function routeGroup(
	run: TrafficRun,
	work: Prepared,
	group: Group,
	context: RunContext,
	sampled: boolean,
) {
	if (group.district < 0) {
		addTo(run.driven, 0, routeInbound(run, work));
		return;
	}
	let row = rowOf(run, group.district, context);
	let junction = run.junctions[group.district] ?? -1;
	if (junction < 0) {
		addTo(run.driven, 0, routeHomes(run, work, group, row));
		return;
	}
	work.tree.access.fill(0);
	addTo(run.driven, 0, routeLocal(work, group, row, junction));
	routeFar(run, work, group, row, junction, sampled);
}

/** Adds `amount` to `totals[index]`. */
function addTo(totals: number[], index: number, amount: number) {
	totals[index] = (totals[index] ?? 0) + amount;
}

/** The trips district `from` sends to each district this hour, by the run's gravity weights. */
function rowOf(run: TrafficRun, from: number, context: RunContext): number[] {
	let minutes = context.minutes[from];
	let row = scaled(
		run.columns.map((column, to) => weightOf(column, minutes?.[to], context.beta)),
		run.productions[from] ?? 0,
	);
	let drivers = context.drivers?.(from) ?? null;
	if (drivers === null) return row;
	return row.map((trips, to) => trips * (drivers[to] ?? 1));
}

/** The regional entry's inbound commuters, routed from the entry to the jobs they fill. */
function routeInbound(run: TrafficRun, work: Prepared): number {
	let trips = work.tree.trips;
	trips.fill(0);
	run.inbound.forEach((count, district) => spread(trips, work.pulls[district], count));
	return loadOrigin(work.network, work.minutes, run.sink, trips, work.tree, work.load);
}

/** A district without a junction: each home routes its own trips over its own tree. */
function routeHomes(run: TrafficRun, work: Prepared, group: Group, row: number[]): number {
	let driven = 0;
	for (let home of group.homes) {
		let trips = work.tree.trips;
		trips.fill(0);
		row.forEach((count, district) => spread(trips, work.pulls[district], count * home.share));
		if (run.sink >= 0) trips[run.sink] = (trips[run.sink] ?? 0) + home.toSink;
		driven += loadOrigin(work.network, work.minutes, home.node, trips, work.tree, work.load);
	}
	return driven;
}

/**
 * The district's trips to other districts and to the entry, from its junction along the
 * junction's tree, with each home's leg to the junction loaded back along the same tree. Their
 * length counts from the junction; a sampled district also measures its largest home's own.
 */
function routeFar(
	run: TrafficRun,
	work: Prepared,
	group: Group,
	row: number[],
	junction: number,
	sampled: boolean,
) {
	let trips = work.tree.trips;
	let access = work.tree.access;
	trips.fill(0);
	for (let [node] of work.pulls[group.district] ?? []) {
		trips[node] = work.spill[node] ?? 0;
		work.spill[node] = 0;
	}
	let far = 0;
	row.forEach((count, district) => {
		if (district === group.district || count === 0) return;
		far += count;
		spread(trips, work.pulls[district], count);
	});
	let toSink = 0;
	for (let home of group.homes) {
		toSink += home.toSink;
		if (home.node === junction) continue;
		access[home.node] = (access[home.node] ?? 0) + home.share * far + home.toSink;
	}
	if (run.sink >= 0) trips[run.sink] = (trips[run.sink] ?? 0) + toSink;
	let meters = loadOrigin(
		work.network,
		work.minutes,
		junction,
		trips,
		work.tree,
		work.load,
		access,
	);
	addTo(run.driven, 1, meters);
	let home = sampled ? sampledHome(group, junction, run.rounds) : undefined;
	if (home !== undefined) {
		addTo(run.driven, 2, routeLength(work.network, work.minutes, home.node, trips, work.tree));
		addTo(run.driven, 3, meters);
	}
	trips.fill(0);
}

/**
 * One home away from the district's junction, picked in proportion to its share at a point that
 * moves each round, so over the city every resident's home is as likely to be measured.
 */
function sampledHome(group: Group, junction: number, round: number): Home | undefined {
	let homes = group.homes.filter((home) => home.node !== junction);
	let total = homes.reduce((sum, home) => sum + home.share, 0);
	let point = (((group.district + 1) * GOLDEN_RATIO + round * GOLDEN_RATIO ** 2) % 1) * total;
	for (let home of homes) {
		point -= home.share;
		if (point < 0) return home;
	}
	return homes.at(-1);
}

/**
 * Trips within the district, each home's routed exactly until the district's jobs settle or
 * `LOCAL_SEARCH_NODES` nodes have; trips to jobs not reached by then leave by the junction, so
 * congestion far away never makes a short trip search the whole city.
 */
function routeLocal(work: Prepared, group: Group, row: number[], junction: number): number {
	let local = work.pulls[group.district] ?? [];
	let within = row[group.district] ?? 0;
	if (within === 0 || local.length === 0) return 0;
	let trips = work.tree.trips;
	let access = work.tree.access;
	let { settled } = work.tree;
	let driven = 0;
	for (let home of group.homes) {
		let sent = within * home.share;
		if (sent === 0) continue;
		spread(trips, local, sent);
		driven += loadOrigin(
			work.network,
			work.minutes,
			home.node,
			trips,
			work.tree,
			work.load,
			undefined,
			local,
			LOCAL_SEARCH_NODES,
		);
		for (let [node] of local) {
			let left = settled[node] === 1 || node === home.node ? 0 : (trips[node] ?? 0);
			if (left > 0) {
				work.spill[node] = (work.spill[node] ?? 0) + left;
				if (home.node !== junction) access[home.node] = (access[home.node] ?? 0) + left;
			}
			trips[node] = 0;
		}
	}
	return driven;
}

/** Adds `count` trips to `trips`, split over a district's job nodes by their pulls. */
function spread(
	trips: Float64Array,
	pulls: ReadonlyArray<readonly [node: number, share: number]> | undefined,
	count: number,
) {
	if (count === 0 || pulls === undefined) return;
	for (let [node, share] of pulls) trips[node] = (trips[node] ?? 0) + count * share;
}
