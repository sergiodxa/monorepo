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
import type { RoadSegment } from "../road-graph";
import type { System } from "../system";
import type { Building, TrafficRun, TrafficState } from "../types";
import type { World } from "../world";

import { busFlowOn, carFactors } from "../buses";
import { DAY, HOUR, WEEK } from "../calendar";
import { congestion } from "../congestion";
import { rectEdgeNeighbors, tileKey } from "../geometry";
import { compareIds } from "../graph";
import { assignOrigins, indexedNetwork } from "../road-assignment";
import { potholesOf } from "../road-wear";
import { directionCapacity, ROAD_DESIGNS } from "../roads";
import { ASSIGNMENT_ITERATIONS, distribute } from "../traffic";
import { calibrated, carShareAt, peakFactor, queueSlope } from "../traffic-model";
import { advanceRun, EXACT_BELOW, gravityColumns, JUNCTION_ABOVE, runUnits } from "../traffic-run";
import { districtOf, freeFlowSkims, isClosed, segmentMeters, segmentMinutes } from "../zones";

/** The share of commuters who drive. */
export const CAR_SHARE = 0.6;

/** The share of a day's commutes made in the busiest hour of the morning. */
export const PEAK_HOUR_SHARE = 0.25;

/** How fast willingness to commute falls with each minute of travel, in the gravity model. */
export const COMMUTE_DETERRENCE = 0.08;

/** Working days in a month, each with a commute out and back. */
export const COMMUTING_DAYS_PER_MONTH = 22;

/** The fastest road a junction may sit on; faster ones are highways, which homes do not front. */
const MAIN_ROAD_SPEED_KMH = 80;

/** A two-lane street's hourly capacity each way: wider roads are main roads. */
const STREET_WIDTH = 800;

/**
 * Assigns the peak hour: a smaller city all at once each week; a large one a share of its
 * districts every hour, publishing the week's flows when the next week begins.
 */
export const traffic: System = {
	name: "traffic",
	interval: HOUR,
	owns: ["roads.segments.*.flow", "stats.commuteCarKm", "traffic"],
	phases: {
		/**
		 * Routes this hour's share, or at a week's start publishes the last week and begins one;
		 * each morning under the calibrated traffic it names the stretch that queues the most.
		 */
		allocate(ctx) {
			advanceTraffic(ctx.world);
			if (ctx.world.data.time % DAY === 0 && calibrated(ctx.world)) {
				ctx.world.report("traffic", { worst: congestion(ctx.world).worst });
			}
		},
	},
};

/**
 * One hour of the peak-hour assignment. A city switches to junction assignment at
 * `JUNCTION_ABOVE` residents and back only below `EXACT_BELOW`, so one hovering near the line
 * keeps its method; the switch takes effect at a week's start.
 */
export function advanceTraffic(world: World) {
	let state = world.data.traffic;
	let hour = Math.floor((world.data.time % WEEK) / HOUR);
	clearClosed(world);
	if (hour !== 0) {
		if (state?.run) advanceRun(state.run, unitsDue(state.run, hour), runContext(world));
		return;
	}
	if (state?.run) publishRun(world, state, state.run);
	let population = world.data.stats.population;
	let method = state?.method ?? "exact";
	if (method === "exact" && population >= JUNCTION_ABOVE) method = "junction";
	if (method === "junction" && population < EXACT_BELOW) method = "exact";
	if (method === "exact") {
		assignPeakHour(world);
		return;
	}
	startJunctionWeek(world);
}

/**
 * Empties every segment closed for repairs within the hour it closes, so the map shows a closed
 * road with no traffic at once; where that traffic goes shows from the next published week.
 */
function clearClosed(world: World) {
	for (let segment of Object.values(world.data.roads.segments)) {
		if (segment.flow === 0 || !isClosed(world, segment)) continue;
		segment.flow = 0;
		world.touchRoadSegment(segment);
	}
}

/**
 * The units a run should have routed by `hour` of its week, spread evenly over the hours after
 * its start, so the last one finishes it and the next week's start only publishes.
 */
function unitsDue(run: TrafficRun, hour: number): number {
	return Math.ceil((runUnits(run) * hour) / (WEEK / HOUR - 1));
}

/** The district travel minutes the hour's trips are spread by. */
function runContext(world: World) {
	return {
		minutes: freeFlowSkims(world).minutes,
		beta: COMMUTE_DETERRENCE,
		drivers: (from: number) => driverFactors(world, from),
	};
}

/**
 * Finishes the run's week, then sets each segment it covered to its busier direction, keeps the
 * flows by direction for the next week, and sets the month's car-km from the distance the last
 * round's trips drove. Segments built during the week carry traffic from the next one.
 */
function publishRun(world: World, state: TrafficState, run: TrafficRun) {
	advanceRun(run, runUnits(run), runContext(world));
	let edges = run.segments.length;
	let flows: Record<string, [number, number]> = {};
	run.segments.forEach((id, edge) => {
		let segment = world.data.roads.segments[id];
		let open = segment !== undefined && !isClosed(world, segment);
		let forward = open ? (run.flows[edge] ?? 0) : 0;
		let back = open ? (run.flows[edges + edge] ?? 0) : 0;
		flows[id] = [forward, back];
		if (segment === undefined) return;
		let flow = Math.round(Math.max(forward, back));
		if (flow === segment.flow) return;
		segment.flow = flow;
		world.touchRoadSegment(segment);
	});
	world.data.stats.commuteCarKm = carKmOf(run.drove / 1000 / peakFactor(world));
	world.data.traffic = {
		method: "junction",
		flows,
		rounds: run.rounds,
		samples: run.samples,
		run: null,
	};
	state.run = null;
}

/**
 * The share of district `from`'s commuters to each district who drive, over the fixed share the
 * hour's demand already counts: what the bus leaves in the car, and when calibrated, more drivers
 * on longer trips; null keeps the fixed share for every trip.
 */
function driverFactors(world: World, from: number): Float64Array | null {
	let bus = carFactors(world, from);
	if (!calibrated(world)) return bus;
	let km = freeFlowSkims(world).km[from];
	if (km === undefined) return bus;
	return Float64Array.from(km, (distance, to) => {
		let share = carShareAt(world, to === from ? 0 : distance) / CAR_SHARE;
		return share * (bus?.[to] ?? 1);
	});
}

/** The month's commuting car-km from the peak hour's vehicle-km. */
function carKmOf(peakKm: number): number {
	return (peakKm / PEAK_HOUR_SHARE) * 2 * COMMUTING_DAYS_PER_MONTH;
}

/** Everything both methods read of the city: its trips' ends, totals and road network. */
interface PeakInputs {
	count: number;
	minutes: ReadonlyArray<ReadonlyArray<number>>;
	homeNodes: Array<Map<string, number>>;
	jobNodes: Array<Map<string, number>>;
	homeShare: number[];
	jobShare: number[];
	productions: number[];
	attractions: number[];
	outbound: number;
	inbound: number;
	segments: RoadSegment[];
	ids: string[];
	indexOf: Map<string, number>;
	links: Array<{ from: number; to: number; freeFlow: number; capacity: number; meters: number }>;
	sink: number;
	districtNodes: Array<string | null>;
}

/**
 * Gathers the peak hour's inputs. Residents who work in the city are matched to its jobs by
 * district; residents who work in the region drive from home to the highway entry, and inbound
 * commuters from it to the jobs they fill. Every trip starts and ends at the road junction beside
 * its building, split within a district by each building's residents or workers.
 */
function peakInputs(world: World): PeakInputs {
	let skims = freeFlowSkims(world);
	let count = skims.districts.length;
	let homes = Array.from({ length: count }, () => 0);
	let jobs = Array.from({ length: count }, () => 0);
	let homeNodes = Array.from({ length: count }, () => new Map<string, number>());
	let jobNodes = Array.from({ length: count }, () => new Map<string, number>());
	let frontage = frontageCache(world);
	for (let building of world.buildings()) {
		let district = districtOf(world, building);
		homes[district] = (homes[district] ?? 0) + building.residents;
		jobs[district] = (jobs[district] ?? 0) + building.workers;
		let node = frontageOf(world, building, frontage) ?? skims.districts[district]?.node ?? null;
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
	let segments = Object.values(world.data.roads.segments);
	let ids = Object.keys(world.data.roads.nodes).sort(compareIds);
	let indexOf = new Map(ids.map((id, index) => [id, index]));
	let entry = regionalEntry(world);
	return {
		count,
		minutes: skims.minutes,
		homeNodes,
		jobNodes,
		homeShare,
		jobShare,
		productions: homeShare.map((share) => share * local),
		attractions: jobShare.map((share) => share * local),
		outbound,
		inbound,
		segments,
		ids,
		indexOf,
		links: segments.map((segment) => linkOf(world, segment, indexOf)),
		sink: entry === null ? -1 : (indexOf.get(entry) ?? -1),
		districtNodes: skims.districts.map((district) => district.node),
	};
}

/** A segment as a link: its ends by index, free-flow minutes, worn capacity and length. */
function linkOf(world: World, segment: RoadSegment, indexOf: ReadonlyMap<string, number>) {
	let design = ROAD_DESIGNS[segment.design];
	return {
		from: indexOf.get(segment.from) ?? 0,
		to: indexOf.get(segment.to) ?? 0,
		freeFlow: segmentMinutes(world, segment),
		capacity:
			design === undefined
				? 0
				: Math.max(
						0,
						directionCapacity(design, 1 - potholesOf(world, segment).capacityLoss) -
							busFlowOn(world, segment.id),
					),
		meters: segmentMeters(world, segment),
	};
}

/**
 * Sets every segment's flow to the passenger-car units an hour of its busier direction in the
 * morning peak, routing every home exactly by successive averages, and keeps the flows by
 * direction for a city that later switches to junctions.
 */
export function assignPeakHour(world: World) {
	let inputs = peakInputs(world);
	let { count, homeNodes, jobNodes, homeShare, jobShare, sink, indexOf, segments } = inputs;
	let trips = distributeAmong(inputs.productions, inputs.attractions, inputs.minutes);
	let network = indexedNetwork(inputs.ids.length, inputs.links);
	network.queueSlope = queueSlope(world);
	let hour = CAR_SHARE * PEAK_HOUR_SHARE * peakFactor(world);
	let pulls = jobNodes.map((nodes) => pullsOf(nodes, indexOf));
	let none = new Float64Array(count);
	let rows = homeNodes.map((nodes, district) => {
		let weight = sumOf(nodes);
		if (weight <= 0 || trips[district] === undefined) return none;
		let row = new Float64Array(count);
		let drivers = driverFactors(world, district);
		for (let to = 0; to < count; to++) {
			row[to] = ((trips[district]?.[to] ?? 0) * hour * (drivers?.[to] ?? 1)) / weight;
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
		let outboundShare = (homeShare[district] ?? 0) * inputs.outbound * hour;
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
		demandRows.push(Float64Array.from(jobShare, (share) => share * inputs.inbound * hour));
		originAt(sink).rows.push([count, 1]);
	}
	let flows = assignOrigins(network, {
		rows: demandRows,
		pulls,
		sink,
		origins: [...origins].sort(([a], [b]) => a - b).map(([node, origin]) => ({ node, ...origin })),
	});
	let peakKm = 0;
	let kept: Record<string, [number, number]> = {};
	for (let [index, segment] of segments.entries()) {
		let forward = flows.forward[index] ?? 0;
		let back = flows.back[index] ?? 0;
		kept[segment.id] = [forward, back];
		peakKm += (forward + back) * ((inputs.links[index]?.meters ?? 0) / 1000);
		let flow = Math.round(Math.max(forward, back));
		if (flow === segment.flow) continue;
		segment.flow = flow;
		world.touchRoadSegment(segment);
	}
	world.data.stats.commuteCarKm = carKmOf(peakKm / peakFactor(world));
	world.data.traffic = { method: "exact", flows: kept, rounds: ASSIGNMENT_ITERATIONS, run: null };
}

/** A district's job nodes by index, each with the share of the district's trips it draws. */
function pullsOf(nodes: ReadonlyMap<string, number>, indexOf: ReadonlyMap<string, number>) {
	let weight = sumOf(nodes);
	if (weight <= 0) return [];
	return [...nodes].flatMap(([node, pull]) => {
		let index = indexOf.get(node);
		return index === undefined ? [] : [[index, pull / weight] as const];
	});
}

/**
 * Begins a week of junction assignment: freezes the network, where trips start and end, each
 * district's junction and the gravity model's column weights, warm-started from the last flows.
 */
function startJunctionWeek(world: World) {
	let previous = world.data.traffic;
	let inputs = peakInputs(world);
	let { indexOf, homeNodes, jobNodes, segments } = inputs;
	let hour = CAR_SHARE * PEAK_HOUR_SHARE * peakFactor(world);
	let homes: number[] = [];
	homeNodes.forEach((nodes, district) => {
		let weight = sumOf(nodes);
		if (weight <= 0) return;
		let outbound = (inputs.homeShare[district] ?? 0) * inputs.outbound * hour;
		for (let [node, residents] of byIndex(nodes, indexOf)) {
			let share = residents / weight;
			homes.push(district, node, share, inputs.sink >= 0 ? outbound * share : 0);
		}
	});
	let pulls: number[] = [];
	jobNodes.forEach((nodes, district) => {
		for (let [node, share] of pullsOf(nodes, indexOf)) pulls.push(district, node, share);
	});
	let flows = Array.from({ length: segments.length * 2 }, () => 0);
	segments.forEach((segment, edge) => {
		let [forward, back] = previous?.flows[segment.id] ?? [0, 0];
		flows[edge] = forward;
		flows[segments.length + edge] = back;
	});
	let run: TrafficRun = {
		segments: segments.map((segment) => segment.id),
		nodes: inputs.ids.length,
		links: inputs.links.flatMap((link) => [
			link.from,
			link.to,
			link.freeFlow,
			link.capacity,
			link.meters,
		]),
		junctions: mainRoadJunctions(world, inputs),
		homes,
		pulls,
		columns: gravityColumns(
			inputs.productions,
			inputs.attractions,
			inputs.minutes,
			COMMUTE_DETERRENCE,
		),
		productions: inputs.productions.map((production) => production * hour),
		inbound: inputs.jobShare.map((share) => share * inputs.inbound * hour),
		sink: inputs.sink,
		done: 0,
		rounds: previous?.rounds ?? 0,
		flows,
		load: Array.from({ length: segments.length * 2 }, () => 0),
		driven: [0, 0, 0, 0],
		drove: 0,
		samples: previous?.samples ?? [0, 0],
		...(calibrated(world) ? { queueSlope: queueSlope(world) } : {}),
	};
	world.data.traffic = {
		method: "junction",
		flows: previous?.flows ?? {},
		rounds: previous?.rounds ?? 0,
		run,
	};
}

/** A district's home nodes as `[index, residents]`, by index. */
function byIndex(nodes: ReadonlyMap<string, number>, indexOf: ReadonlyMap<string, number>) {
	return [...nodes]
		.flatMap(([node, residents]) => {
			let index = indexOf.get(node);
			return index === undefined || residents <= 0 ? [] : [[index, residents] as const];
		})
		.sort(([a], [b]) => a - b);
}

/**
 * Each district's junction: its node on the widest road below a highway, nearest the district's
 * centre. A district whose widest road is a street takes the nearest main road it can reach in an
 * adjoining district instead, so its far trips still leave by a main road; -1 for no road node.
 */
function mainRoadJunctions(world: World, inputs: PeakInputs): number[] {
	let widest = roadWidths(inputs);
	let chunk = world.layers.transport.chunkSize;
	let columns = Math.ceil(world.data.config.width / chunk);
	let rows = Math.ceil(world.data.config.height / chunk);
	let centre = (district: number) => ({
		x: (district % columns) * chunk + chunk / 2,
		y: Math.floor(district / columns) * chunk + chunk / 2,
	});
	let own = inputs.districtNodes.map(() => ({ node: -1, width: -1, distance: Infinity }));
	let near = inputs.districtNodes.map(() => ({ node: -1, distance: Infinity }));
	inputs.ids.forEach((id, index) => {
		let node = world.data.roads.nodes[id];
		if (node === undefined) return;
		let district = districtOf(world, node);
		let width = widest[index] ?? 0;
		let mine = own[district];
		let home = centre(district);
		let distance = Math.hypot(node.x - home.x, node.y - home.y);
		if (
			mine !== undefined &&
			(width > mine.width || (width === mine.width && distance < mine.distance))
		) {
			own[district] = { node: index, width, distance };
		}
		if (width <= STREET_WIDTH) return;
		for (let neighbour of adjoining(district, columns, rows)) {
			let current = near[neighbour];
			let point = centre(neighbour);
			let away = Math.hypot(node.x - point.x, node.y - point.y);
			if (current !== undefined && away < current.distance) {
				near[neighbour] = { node: index, distance: away };
			}
		}
	});
	let component = components(inputs);
	return own.map((choice, district) => {
		if (choice.node < 0 || choice.width > STREET_WIDTH) return choice.node;
		let fallback = near[district]?.node ?? -1;
		if (fallback < 0 || component[fallback] !== component[choice.node]) return choice.node;
		return fallback;
	});
}

/**
 * Each road node's widest open road below a highway, in vehicles an hour each way; 0 for
 * highways and closed roads.
 */
function roadWidths(inputs: PeakInputs): Float64Array {
	let widest = new Float64Array(inputs.ids.length);
	for (let [index, segment] of inputs.segments.entries()) {
		if (!Number.isFinite(inputs.links[index]?.freeFlow ?? Infinity)) continue;
		let design = ROAD_DESIGNS[segment.design];
		let width =
			design === undefined || design.speedKmh > MAIN_ROAD_SPEED_KMH
				? 0
				: design.lanesPerDirection * design.capacityPerLane;
		for (let id of [segment.from, segment.to]) {
			let index = inputs.indexOf.get(id);
			if (index !== undefined) widest[index] = Math.max(widest[index] ?? 0, width);
		}
	}
	return widest;
}

/** The up to eight districts that share an edge or a corner with `district`. */
function adjoining(district: number, columns: number, rows: number): number[] {
	let x = district % columns;
	let y = Math.floor(district / columns);
	let around: number[] = [];
	for (let dy = -1; dy <= 1; dy++) {
		for (let dx = -1; dx <= 1; dx++) {
			let nx = x + dx;
			let ny = y + dy;
			if ((dx !== 0 || dy !== 0) && nx >= 0 && ny >= 0 && nx < columns && ny < rows) {
				around.push(ny * columns + nx);
			}
		}
	}
	return around;
}

/** Each road node's connected piece of the network, so a junction is one its homes can reach. */
function components(inputs: PeakInputs): Int32Array {
	let parent = Int32Array.from(inputs.ids, (_, index) => index);
	let root = (node: number): number => {
		let at = node;
		while (parent[at] !== at) {
			let up = parent[at] ?? at;
			parent[at] = parent[up] ?? up;
			at = up;
		}
		return at;
	};
	for (let link of inputs.links) {
		if (Number.isFinite(link.freeFlow)) parent[root(link.from)] = root(link.to);
	}
	return parent.map((_, index) => root(index));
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

/** Each road graph's road nodes by tile, and each building's frontage node on it. */
interface Frontage {
	nodeAt: Map<string, string> | null;
	byBuilding: Map<string, string | null>;
}

/** Frontage worked out per road graph; a graph is rebuilt whenever the roads change. */
const FRONTAGE = new WeakMap<object, Frontage>();

/** The frontage cache for the world's current roads. */
function frontageCache(world: World): Frontage {
	let network = world.network();
	let cache = FRONTAGE.get(network);
	if (cache === undefined) {
		cache = { nodeAt: null, byBuilding: new Map() };
		FRONTAGE.set(network, cache);
	}
	return cache;
}

/** A building's frontage node, worked out once for as long as the roads stand as they are. */
function frontageOf(world: World, building: Building, cache: Frontage): string | null {
	let known = cache.byBuilding.get(building.id);
	if (known !== undefined) return known;
	cache.nodeAt ??= new Map(
		Object.values(world.data.roads.nodes).map((node) => [tileKey(node), node.id]),
	);
	let node = frontageNode(world, building, cache.nodeAt);
	cache.byBuilding.set(building.id, node);
	return node;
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
