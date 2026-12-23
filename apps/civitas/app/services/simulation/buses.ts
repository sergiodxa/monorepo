/**
 * City bus lines: the road route through a line's waypoints, its stops, what running it costs,
 * the service frozen at each week's start, and what commuters pay in minutes to ride it, which
 * traffic weighs against the car for every pair of districts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RoadSegment } from "./road-graph";
import type { BusLine, BusService, TransitState } from "./types";
import type { World } from "./world";

import { pumpPriceIn } from "./fuel-purchases";
import { MinHeap } from "./graph";
import { toCentavos } from "./money";
import { policyFor } from "./policies";
import { IndexHeap } from "./road-assignment";
import { directionCapacity, ROAD_DESIGNS } from "./roads";
import { BPR_ALPHA, BPR_BETA, bprMinutes } from "./traffic";
import { queueSlope } from "./traffic-model";
import {
	cycleMinutes,
	DWELL_MINUTES,
	TRANSFER_PENALTY_MINUTES,
	TRANSIT_VEHICLES,
	vehiclesNeeded,
	waitMinutes,
} from "./transit";
import { carCostPerKm } from "./vehicle-costs";
import { basicWage } from "./wages";
import {
	districtOf,
	districts,
	isClosed,
	segmentMeters,
	segmentMinutes,
	travelSkims,
} from "./zones";

/** The vehicle every city bus line runs. */
export const BUS_VEHICLE = "bus-diesel";

/** Passenger-car units one bus takes up on the road. */
export const BUS_PCU = 3;

/** How far apart stops are placed along a route, at the next junction past it. */
export const STOP_SPACING_METERS = 400;

/** The farthest a commuter walks to or from a stop. */
export const MAX_WALK_METERS = 800;

/** Walking speed, in metres a minute. */
export const WALK_METERS_PER_MINUTE = 80;

/** Peak hours a day, run at a line's full frequency; the rest of the service day runs at half. */
export const PEAK_HOURS_PER_DAY = 4;

/** Off-peak hours of service a day. */
export const OFF_PEAK_HOURS_PER_DAY = 14;

/** Days in a month a line runs, for its crew, fuel and maintenance. */
export const SERVICE_DAYS_PER_MONTH = 30;

/** Working days a month commuters ride, and pay fares on. */
export const RIDING_DAYS_PER_MONTH = 22;

/**
 * Driver hours paid per vehicle-hour: shift changes, breaks, runs to and from the depot, and
 * cover for leave, sickness and training, about 2.5 drivers for every bus on the road all day.
 */
export const CREW_OVERHEAD = 1.35;

/** A driver's hourly pay as a multiple of the basic wage's hourly rate, a skilled licence's. */
export const DRIVER_WAGE_FACTOR = 1.5;

/** Mechanics, controllers and office staff per bus owned. */
export const STAFF_PER_BUS = 0.5;

/** Their pay as a multiple of the basic wage. */
export const STAFF_WAGE_FACTOR = 1.2;

/**
 * Insurance, ticketing, cleaning and administration per bus-km, booked with maintenance: they
 * grow with the service run, so a short line carries little of them and a big network a lot.
 */
export const BUS_OVERHEAD_PER_KM = 0.35;

/**
 * The share of the full fare an average ride pays, once children, students and pensioners ride
 * at a reduced fare or free.
 */
export const PAID_FARE_SHARE = 0.8;

/** Buses kept beyond those in service, for repairs and breakdowns, rounded to whole buses. */
export const SPARE_SHARE = 0.1;

/** Years a bus serves; each month sets aside its share of a replacement. */
export const BUS_LIFE_YEARS = 12;

/** Minutes a bus loses slowing for, and pulling out of, each stop beyond the boarding itself. */
export const STOP_LOSS_MINUTES = 0.3;

/** Least minutes a bus waits over each round trip, to keep to its timetable. */
export const LAYOVER_MINUTES = 3;

/** The share of a round trip a bus waits, when that is longer than the least. */
export const LAYOVER_SHARE = 0.1;

/**
 * How much longer a minute walking to the stop or waiting for the bus feels than one riding it,
 * so short trips, mostly walk and wait, win few drivers.
 */
export const OUT_OF_VEHICLE_WEIGHT = 2;

/** Hours a month the basic wage pays for. */
export const PAID_HOURS_PER_MONTH = 176;

/** Tyres, parts and servicing per bus-km, in currency units: about two-thirds of its diesel. */
export const BUS_MAINTENANCE_PER_KM = 0.2;

/** The fare a city charges per ride before it enacts a fare policy, in currency units. */
export const DEFAULT_FARE = 0.6;

/** Money a commuter weighs as one minute of travel, in currency units. */
export const VALUE_OF_MINUTE = 0.07;

/** What a car trip costs beyond its running cost per km: parking and the car's own time. */
export const CAR_TRIP_COST = 0.8;

/** How sharply commuters prefer the cheaper of car and bus, per minute of difference. */
export const MODE_SCALE = 0.1;

/** The building type lines are kept and serviced at; its `busBerths` bound their fleets. */
export const DEPOT_TYPE = "bus-depot";

/** A route through waypoints: its segments and nodes in running order, and its length. */
export interface Route {
	segments: string[];
	nodes: string[];
	meters: number;
}

/** What a line costs and brings in a month, in centavos. */
export interface LineMonth {
	/** Drivers, and the staff kept for each bus owned. */
	crew: number;
	fuel: number;
	/** Repairs and parts, with insurance, ticketing, cleaning and administration. */
	maintenance: number;
	/** Set aside for buses that wear out, paid out as replacements are bought. */
	renewal: number;
	fares: number;
}

/**
 * The fastest open road route through `waypoints` in order, at free-flow speed, or null when a
 * waypoint is not a road node or no road joins two consecutive ones.
 */
export function routeThrough(world: World, waypoints: ReadonlyArray<string>): Route | null {
	let { nodes } = world.data.roads;
	if (waypoints.length < 2 || waypoints.some((id) => !Object.hasOwn(nodes, id))) return null;
	let route: Route = { segments: [], nodes: [waypoints[0] ?? ""], meters: 0 };
	for (let index = 1; index < waypoints.length; index++) {
		let leg = fastestPath(world, waypoints[index - 1] ?? "", waypoints[index] ?? "");
		if (leg === null) return null;
		for (let [segment, node] of leg) {
			route.segments.push(segment);
			route.nodes.push(node);
			let found = world.data.roads.segments[segment];
			if (found !== undefined) route.meters += segmentMeters(world, found);
		}
	}
	return route;
}

/** The `[segment, node]` steps of the fastest open path from `from` to `to`, or null. */
function fastestPath(world: World, from: string, to: string): Array<[string, string]> | null {
	if (from === to) return [];
	let graph = world.network().graph;
	let distance = new Map<string, number>([[from, 0]]);
	let via = new Map<string, [string, string]>();
	let queue = new MinHeap();
	queue.push(0, from);
	let done = new Set<string>();
	for (let entry = queue.pop(); entry !== undefined; entry = queue.pop()) {
		let [cost, node] = entry;
		if (done.has(node)) continue;
		done.add(node);
		if (node === to) break;
		for (let step of graph.neighbors(node)) {
			let segment = world.data.roads.segments[step.edge];
			if (segment === undefined) continue;
			let next = cost + segmentMinutes(world, segment);
			if (!Number.isFinite(next) || next >= (distance.get(step.node) ?? Infinity)) continue;
			distance.set(step.node, next);
			via.set(step.node, [step.edge, node]);
			queue.push(next, step.node);
		}
	}
	if (!done.has(to)) return null;
	let steps: Array<[string, string]> = [];
	for (let node = to; node !== from;) {
		let back = via.get(node);
		if (back === undefined) return null;
		steps.push([back[0], node]);
		node = back[1];
	}
	return steps.reverse();
}

/**
 * The route's stops: both ends, and between them the nodes nearest to even spacing no wider
 * than `STOP_SPACING_METERS`, so a short line still stops along its middle. A node closer than
 * half that spacing to the stop before or to the last end is passed over.
 */
export function stopsAlong(world: World, route: Route): string[] {
	let first = route.nodes[0];
	let lastNode = route.nodes.at(-1);
	if (first === undefined || lastNode === undefined) return [];
	let at = [0];
	route.segments.forEach((id) => {
		let segment = world.data.roads.segments[id];
		at.push((at.at(-1) ?? 0) + (segment === undefined ? 0 : segmentMeters(world, segment)));
	});
	let length = at.at(-1) ?? 0;
	let gaps = Math.max(1, Math.ceil(length / STOP_SPACING_METERS - 1e-9));
	let gap = length / gaps;
	let stops = [first];
	let previous = 0;
	for (let step = 1; step < gaps; step++) {
		let target = step * gap;
		let best = -1;
		for (let index = 1; index < route.nodes.length - 1; index++) {
			let here = at[index] ?? 0;
			if (here - (at[previous] ?? 0) < gap / 2 || length - here < gap / 2) continue;
			if (best < 0 || Math.abs(here - target) < Math.abs((at[best] ?? 0) - target)) best = index;
		}
		let node = route.nodes[best];
		if (best <= previous || node === undefined || node === stops.at(-1)) continue;
		stops.push(node);
		previous = best;
	}
	if (lastNode !== stops.at(-1)) stops.push(lastNode);
	return stops;
}

/**
 * Riding minutes between consecutive stops, at the roads' last peak flows with every bus on
 * them (or on empty streets, for `free`), plus a dwell at the stop boarded; the bus shares the
 * cars' congestion.
 */
export function legMinutes(
	world: World,
	route: Route,
	stops: ReadonlyArray<string>,
	traffic: "peak" | "free" = "peak",
): number[] {
	let legs: number[] = [];
	let at = 0;
	let running = 0;
	let minutes = traffic === "peak" ? congestedMinutes : segmentMinutes;
	route.segments.forEach((id, index) => {
		let segment = world.data.roads.segments[id];
		running += segment === undefined ? Infinity : minutes(world, segment);
		let node = route.nodes[index + 1];
		if (node !== undefined && node === stops[at + 1]) {
			legs.push(running + DWELL_MINUTES + STOP_LOSS_MINUTES);
			running = 0;
			at += 1;
		}
	});
	return legs;
}

/** Peak minutes against free-flow minutes from which a segment counts as slowing its buses. */
export const CONGESTED_RATIO = 1.5;

/** How full a line's buses run at the peak: its busiest leg's riders against its seats. */
export type BusLoad = "empty" | "fine" | "full";

/** The busiest leg's share of seats below which a line runs empty. */
export const EMPTY_LOAD = 0.3;

/** The busiest leg's share of seats from which a line runs full. */
export const FULL_LOAD = 0.9;

/** Whether a line's peak riders on its busiest leg, `peak` an hour, fill the seats it runs. */
export function loadOf(peak: number, frequency: number): BusLoad {
	let seats = frequency * (TRANSIT_VEHICLES[BUS_VEHICLE]?.capacity ?? 0);
	if (seats <= 0) return "full";
	let share = peak / seats;
	if (share < EMPTY_LOAD) return "empty";
	return share >= FULL_LOAD ? "full" : "fine";
}

/**
 * The route's segments in running order, each marked when its peak traffic slows buses to
 * `CONGESTED_RATIO` times their free-flow minutes or worse; the place a bus lane would help.
 */
export function routeTraffic(world: World, route: ReadonlyArray<string>) {
	return route.map((id) => {
		let segment = world.data.roads.segments[id];
		if (segment === undefined) return { id, congested: false };
		let free = segmentMinutes(world, segment);
		let peak = congestedMinutes(world, segment);
		return { id, congested: Number.isFinite(peak) && peak >= free * CONGESTED_RATIO };
	});
}

/** A segment's minutes at its last peak flow and the buses this week runs on it. */
function congestedMinutes(world: World, segment: RoadSegment): number {
	let design = ROAD_DESIGNS[segment.design];
	if (design === undefined || isClosed(world, segment)) return Infinity;
	let free = segmentMinutes(world, segment);
	return bprMinutes(free, segment.flow + busFlowOn(world, segment.id), directionCapacity(design), {
		alpha: BPR_ALPHA,
		beta: BPR_BETA,
		slope: queueSlope(world),
	});
}

/** The fare per ride the city charges today, in currency units: the policy's, or the default. */
export function fareIn(world: World): number {
	let policy = policyFor(world.data, world.municipality, "transit-fares");
	if (policy === null) return DEFAULT_FARE;
	if (policy.policy === "transit-fares/free") return 0;
	return policy.parameters.perTrip ?? DEFAULT_FARE;
}

/** The service one line runs this week, from its stored route at today's road times. */
export function serviceOf(world: World, line: BusLine): BusService | null {
	let route = storedRoute(world, line);
	if (route === null || line.stops.length < 2) return null;
	let legs = legMinutes(world, route, line.stops);
	if (legs.length !== line.stops.length - 1 || legs.some((minutes) => !Number.isFinite(minutes))) {
		return null;
	}
	let cycle = lineCycle(legs);
	let running = inService(line.fleet);
	let sustained = Math.min(line.frequency, (running * 60) / Math.max(cycle, 1));
	return {
		line: line.id,
		stops: [...line.stops],
		legs,
		route: [...line.route],
		frequency: sustained,
		km: route.meters / 1000,
		cycle,
	};
}

/**
 * Minutes the peak adds to a line's round trip over empty streets, from its stored route; 0 for
 * a line whose route can no longer run.
 */
export function peakDelay(world: World, line: BusLine, cycle: number): number {
	let route = storedRoute(world, line);
	if (route === null) return 0;
	let free = legMinutes(world, route, line.stops, "free");
	if (free.some((minutes) => !Number.isFinite(minutes))) return 0;
	return Math.max(0, cycle - lineCycle(free));
}

/**
 * A round trip's minutes from its legs' running and stop times, with the layover that keeps a
 * timetable: the least or a tenth of the trip, whichever is longer.
 */
export function lineCycle(legs: ReadonlyArray<number>): number {
	let cycle = cycleMinutes(legs.map((minutes) => minutes - DWELL_MINUTES));
	return cycle + Math.max(LAYOVER_MINUTES, LAYOVER_SHARE * cycle);
}

/**
 * Buses a line owns to keep `frequency` on its `cycle`: those in service and a tenth more as
 * spares, rounded to whole buses, so a line of up to four buses keeps none.
 */
export function fleetNeeded(cycle: number, frequency: number): number {
	let running = vehiclesNeeded(cycle, frequency);
	return running + Math.round(running * SPARE_SHARE);
}

/** The most buses a fleet of `fleet` keeps in service once its spares are set aside. */
export function inService(fleet: number): number {
	let running = Math.floor(fleet / (1 + SPARE_SHARE));
	while (running + 1 + Math.round((running + 1) * SPARE_SHARE) <= fleet) running += 1;
	while (running > 0 && running + Math.round(running * SPARE_SHARE) > fleet) running -= 1;
	return running;
}

/** A line's stored route with its nodes and length, or null once a segment of it is gone. */
function storedRoute(world: World, line: BusLine): Route | null {
	let first = line.waypoints[0];
	if (first === undefined) return null;
	let route: Route = { segments: [...line.route], nodes: [first], meters: 0 };
	for (let id of line.route) {
		let segment = world.data.roads.segments[id];
		let at = route.nodes.at(-1);
		if (segment === undefined || at === undefined) return null;
		route.nodes.push(segment.from === at ? segment.to : segment.from);
		route.meters += segmentMeters(world, segment);
	}
	return route;
}

/** Bus-km a line runs a day, both ways, at full peak and half off-peak frequency. */
export function busKmPerDay(frequency: number, km: number): number {
	let runs = frequency * PEAK_HOURS_PER_DAY + frequency * 0.5 * OFF_PEAK_HOURS_PER_DAY;
	return 2 * runs * km;
}

/** Vehicle-hours a line runs a day on its `cycle`-minute round trip. */
export function busHoursPerDay(frequency: number, cycle: number): number {
	return (
		vehiclesNeeded(cycle, frequency) * PEAK_HOURS_PER_DAY +
		vehiclesNeeded(cycle, frequency * 0.5) * OFF_PEAK_HOURS_PER_DAY
	);
}

/** A driver's pay per hour today, in currency units. */
export function driverHourly(world: World): number {
	return (basicWage(world) / PAID_HOURS_PER_MONTH) * DRIVER_WAGE_FACTOR;
}

/**
 * What a line running `frequency` on a `cycle`-minute round trip of `km` each way, owning `fleet`
 * buses, costs a month, and what `ridersPerDay` bring in fares, in centavos.
 */
export function lineMonth(
	world: World,
	figures: { frequency: number; cycle: number; km: number; ridersPerDay: number; fleet: number },
): LineMonth {
	let vehicle = TRANSIT_VEHICLES[BUS_VEHICLE];
	let kmPerDay = busKmPerDay(figures.frequency, figures.km);
	let hours = busHoursPerDay(figures.frequency, figures.cycle) * CREW_OVERHEAD;
	let litres = kmPerDay * (vehicle?.energyPerKm ?? 0) * SERVICE_DAYS_PER_MONTH;
	let drivers = hours * (vehicle?.crew ?? 1) * driverHourly(world) * SERVICE_DAYS_PER_MONTH;
	let staff = figures.fleet * STAFF_PER_BUS * basicWage(world) * STAFF_WAGE_FACTOR;
	return {
		crew: toCentavos(drivers + staff),
		fuel: toCentavos(litres * pumpPriceIn(world)),
		maintenance: toCentavos(
			kmPerDay * (BUS_MAINTENANCE_PER_KM + BUS_OVERHEAD_PER_KM) * SERVICE_DAYS_PER_MONTH,
		),
		renewal: toCentavos((figures.fleet * (vehicle?.price ?? 0)) / (BUS_LIFE_YEARS * 12)),
		fares: toCentavos(
			figures.ridersPerDay * RIDING_DAYS_PER_MONTH * fareIn(world) * PAID_FARE_SHARE,
		),
	};
}

/** The service this week runs, as the week's start froze it; none without lines. */
export function weekService(world: World): ReadonlyArray<BusService> {
	return world.data.transit?.service ?? [];
}

/** Each segment's buses an hour each way at the peak, as passenger-car units, per service. */
const BUS_FLOWS = new WeakMap<ReadonlyArray<BusService>, Map<string, number>>();

/** Passenger-car units of buses an hour each way at the peak on segment `id` this week. */
export function busFlowOn(world: World, id: string): number {
	let service = weekService(world);
	if (service.length === 0) return 0;
	let flows = BUS_FLOWS.get(service);
	if (flows === undefined) {
		flows = new Map();
		for (let line of service) {
			for (let segment of new Set(line.route)) {
				flows.set(segment, (flows.get(segment) ?? 0) + line.frequency * BUS_PCU);
			}
		}
		BUS_FLOWS.set(service, flows);
	}
	return flows.get(id) ?? 0;
}

/**
 * What riding the bus costs from each district to each other, in generalised minutes (walks,
 * wait, ride, transfers and the fare), and the line each trip last rides; Infinity and -1 where
 * no line serves the pair. Rows are row-major over districts.
 */
export interface BusSkims {
	count: number;
	minutes: Float32Array;
	line: Int16Array;
	/** The clock minutes of each pair's cheapest trip: walks, waits and rides, door to door. */
	real: Float32Array;
}

/** Bus skims per week's service and fare. */
const BUS_SKIMS = new WeakMap<ReadonlyArray<BusService>, { fare: number; skims: BusSkims }>();

/**
 * The week's bus skims, or null without service. They depend only on the frozen service, the
 * map and the fare, so a loaded game measures the same ones.
 */
export function busSkims(world: World): BusSkims | null {
	let service = weekService(world);
	if (service.length === 0) return null;
	let fare = fareIn(world);
	let cached = BUS_SKIMS.get(service);
	if (cached !== undefined && cached.fare === fare) return cached.skims;
	let skims = measureBusSkims(world, service, fare);
	BUS_SKIMS.set(service, { fare, skims });
	return skims;
}

/**
 * Measures bus skims over a graph of stops: commuters walk to a stop, wait half a headway, ride,
 * may change at a stop two lines share for a penalty, and walk from the last stop.
 */
export function measureBusSkims(
	world: World,
	service: ReadonlyArray<BusService>,
	fare: number,
): BusSkims {
	let zones = districts(world);
	let count = zones.length;
	let graph = stopGraph(service);
	let walks = walkTable(world, graph.streets, count);
	let minutes = new Float32Array(count * count).fill(Infinity);
	let line = new Int16Array(count * count).fill(-1);
	let real = new Float32Array(count * count).fill(Infinity);
	let fareMinutes = fare / VALUE_OF_MINUTE - TRANSFER_PENALTY_MINUTES;
	let best = new Float64Array(graph.size);
	let last = new Int16Array(graph.size);
	let elapsed = new Float64Array(graph.size);
	let done = new Uint8Array(graph.size);
	let heap = new IndexHeap();
	for (let from = 0; from < count; from++) {
		let starts = walks.byDistrict[from] ?? [];
		if (starts.length === 0) continue;
		cheapestRides(graph, starts, { best, last, elapsed, done }, heap);
		let row = from * count;
		for (let street = 0; street < graph.streets.length; street++) {
			let reached = best[street] ?? Infinity;
			if (!Number.isFinite(reached) || (last[street] ?? -1) < 0) continue;
			for (let [to, walk] of walks.byStreet[street] ?? []) {
				if (to === from) continue;
				let cost = reached + walk + fareMinutes;
				if (cost < (minutes[row + to] ?? Infinity)) {
					minutes[row + to] = cost;
					line[row + to] = last[street] ?? -1;
					real[row + to] = (elapsed[street] ?? 0) + walk / OUT_OF_VEHICLE_WEIGHT;
				}
			}
		}
	}
	return { count, minutes, line, real };
}

/** The stops as a graph: a street node per stop's road node, then a platform per line stop. */
interface StopGraph {
	/** Road node ids, the first `streets.length` graph nodes. */
	streets: string[];
	size: number;
	/** Where each graph node's edges start in `targets`, `minutes` and `lines`, and where the last ends. */
	firsts: Int32Array;
	targets: Int32Array;
	minutes: Float64Array;
	/** The clock minutes each edge takes: the wait without its weight or penalty, or the ride. */
	real: Float64Array;
	/** The line each edge rides, or -1 for a boarding. */
	lines: Int16Array;
}

/** Builds the stop graph: boarding costs a wait and a change penalty, alighting nothing. */
function stopGraph(service: ReadonlyArray<BusService>): StopGraph {
	let streets = [...new Set(service.flatMap((line) => line.stops))].sort();
	let streetOf = new Map(streets.map((id, index) => [id, index]));
	let edges: Array<Array<readonly [number, number, number, number]>> = streets.map(() => []);
	service.forEach((line, index) => {
		let waiting = waitMinutes(line.frequency);
		let wait = waiting * OUT_OF_VEHICLE_WEIGHT + TRANSFER_PENALTY_MINUTES;
		let base = edges.length;
		line.stops.forEach((stop, at) => {
			let street = streetOf.get(stop) ?? 0;
			edges.push([[street, 0, index, 0]]);
			edges[street]?.push([base + at, wait, -1, waiting]);
			let ahead = line.legs[at];
			let behind = line.legs[at - 1];
			let platform = edges[base + at];
			if (ahead !== undefined) platform?.push([base + at + 1, ahead, index, ahead]);
			if (behind !== undefined) platform?.push([base + at - 1, behind, index, behind]);
		});
	});
	let firsts = new Int32Array(edges.length + 1);
	edges.forEach((out, node) => (firsts[node + 1] = (firsts[node] ?? 0) + out.length));
	let total = firsts[edges.length] ?? 0;
	let targets = new Int32Array(total);
	let minutes = new Float64Array(total);
	let lines = new Int16Array(total);
	let real = new Float64Array(total);
	edges.forEach((out, node) => {
		out.forEach(([to, cost, line, clock], index) => {
			let at = (firsts[node] ?? 0) + index;
			targets[at] = to;
			minutes[at] = cost;
			lines[at] = line;
			real[at] = clock;
		});
	});
	return { streets, size: edges.length, firsts, targets, minutes, real, lines };
}

/** Which districts each stop's street node is within walking distance of, and back. */
interface WalkTable {
	byDistrict: Array<Array<readonly [street: number, minutes: number]>>;
	byStreet: Array<Array<readonly [district: number, minutes: number]>>;
}

/** The districts whose centre lies within `MAX_WALK_METERS` of one of `stops`, the road nodes a line stops at. */
export function districtsNear(world: World, stops: ReadonlyArray<string>): Set<number> {
	let table = walkTable(world, stops, districts(world).length);
	return new Set(table.byStreet.flatMap((reached) => reached.map(([district]) => district)));
}

/** Weighted walking minutes from each district's centre to every stop within `MAX_WALK_METERS`. */
function walkTable(world: World, streets: ReadonlyArray<string>, count: number): WalkTable {
	let chunk = world.layers.transport.chunkSize;
	let columns = Math.ceil(world.data.config.width / chunk);
	let tile = world.data.config.tileSizeMeters;
	let reach = Math.ceil(MAX_WALK_METERS / (chunk * tile)) + 1;
	let byDistrict: WalkTable["byDistrict"] = Array.from({ length: count }, () => []);
	let byStreet: WalkTable["byStreet"] = streets.map(() => []);
	streets.forEach((id, street) => {
		let node = world.data.roads.nodes[id];
		if (node === undefined) return;
		let home = districtOf(world, node);
		let column = home % columns;
		let row = Math.floor(home / columns);
		for (let dy = -reach; dy <= reach; dy++) {
			for (let dx = -reach; dx <= reach; dx++) {
				let x = column + dx;
				let y = row + dy;
				let district = y * columns + x;
				if (x < 0 || x >= columns || y < 0 || district >= count) continue;
				let centreX = (x + 0.5) * chunk;
				let centreY = (y + 0.5) * chunk;
				let meters = (Math.abs(node.x - centreX) + Math.abs(node.y - centreY)) * tile;
				if (meters > MAX_WALK_METERS) continue;
				let walk = (meters / WALK_METERS_PER_MINUTE) * OUT_OF_VEHICLE_WEIGHT;
				byDistrict[district]?.push([street, walk]);
				byStreet[street]?.push([district, walk]);
			}
		}
	});
	return { byDistrict, byStreet };
}

/** One search's results per graph node, reused from search to search. */
interface Rides {
	best: Float64Array;
	last: Int16Array;
	/** Clock minutes along each node's cheapest trip. */
	elapsed: Float64Array;
	done: Uint8Array;
}

/**
 * The cheapest minutes from `starts` to every graph node, the line last ridden into each and
 * the clock minutes of that trip, into `rides`; equal costs settle in node order, so every run
 * finds the same rides.
 */
function cheapestRides(
	graph: StopGraph,
	starts: ReadonlyArray<readonly [number, number]>,
	rides: Rides,
	heap: IndexHeap,
) {
	let { best, last, elapsed, done } = rides;
	best.fill(Infinity);
	last.fill(-1);
	elapsed.fill(Infinity);
	done.fill(0);
	let { firsts, targets, minutes, real, lines } = graph;
	for (let [street, walk] of starts) {
		if (walk >= (best[street] ?? Infinity)) continue;
		best[street] = walk;
		elapsed[street] = walk / OUT_OF_VEHICLE_WEIGHT;
		heap.push(walk, street);
	}
	while (heap.size > 0) {
		let node = heap.popNode();
		if (done[node] === 1) continue;
		done[node] = 1;
		let cost = best[node] ?? Infinity;
		let end = firsts[node + 1] ?? 0;
		for (let at = firsts[node] ?? 0; at < end; at++) {
			let to = targets[at] ?? 0;
			let next = cost + (minutes[at] ?? 0);
			if (next >= (best[to] ?? Infinity)) continue;
			best[to] = next;
			elapsed[to] = (elapsed[node] ?? 0) + (real[at] ?? 0);
			let line = lines[at] ?? -1;
			last[to] = line >= 0 ? line : (last[node] ?? -1);
			heap.push(next, to);
		}
	}
}

/**
 * The share of drivers between two districts who take the bus instead: a logit on the bus's
 * generalised minutes against the car's time, running cost and trip cost.
 */
export function busShare(busMinutes: number, carMinutes: number, carKm: number, perKm: number) {
	if (!Number.isFinite(busMinutes) || !Number.isFinite(carMinutes)) return 0;
	let car = carMinutes + (carKm * perKm + CAR_TRIP_COST) / VALUE_OF_MINUTE;
	return 1 / (1 + Math.exp(MODE_SCALE * (busMinutes - car)));
}

/**
 * How commuters without a car get to work without a bus: half walk and half cycle, each at the
 * pace in km/h they keep over a whole commute.
 */
export const ACTIVE_PACES: ReadonlyArray<{ share: number; kmh: number }> = [
	{ share: 0.5, kmh: 4.8 },
	{ share: 0.5, kmh: 15 },
];

/** Minutes to cover `km` by road at `kmh`. */
export function activeMinutes(km: number, kmh: number): number {
	return (km / kmh) * 60;
}

/**
 * The share of commuters without a car, going `km` by road at `kmh` on foot or by bike, who
 * take the bus instead: a logit on the bus's generalised minutes against their own.
 */
export function walkerShare(busMinutes: number, km: number, kmh: number) {
	if (!Number.isFinite(busMinutes) || !Number.isFinite(km)) return 0;
	return 1 / (1 + Math.exp(MODE_SCALE * (busMinutes - activeMinutes(km, kmh))));
}

/** Whether people without a car ride the buses in `world`, as its settings say. */
export function everyoneRides(world: World): boolean {
	return world.data.config.settings.transitRiders === "everyone";
}

/**
 * The service every line runs this week, frozen at the week's start in `transit.service` so the
 * week's traffic, riders and bus traffic read one set of figures; a line lacking buses for its
 * frequency runs what its fleet sustains.
 */
export function freezeService(world: World) {
	let transit = world.data.transit;
	if (transit === undefined) return;
	let service: BusService[] = [];
	for (let line of Object.values(transit.lines)) {
		let depot = world.data.buildings[line.depot];
		if (depot === undefined) continue;
		let running = serviceOf(world, line);
		if (running !== null && running.frequency > 0) service.push(running);
	}
	transit.service = service;
	transit.carPerKm = carCostPerKm(world);
}

/** A car's running cost per km this week, as its start froze it. */
export function weekCarPerKm(world: World): number {
	return world.data.transit?.carPerKm ?? carCostPerKm(world);
}

/**
 * Sets the week's service to `next`, the same lines with new figures that leave their stops and
 * minutes alone, so the bus skims already measured for the week carry over.
 */
export function replaceService(world: World, next: BusService[]) {
	let transit = world.data.transit;
	if (transit === undefined) return;
	let measured = BUS_SKIMS.get(transit.service);
	if (measured !== undefined) BUS_SKIMS.set(next, measured);
	transit.service = next;
}

/** A fresh transit state, for the first line a city draws. */
export function emptyTransit(): TransitState {
	return { lines: {}, service: [] };
}

/** Each origin's car factors, per week's bus skims and the car skims they were weighed against. */
const CAR_FACTORS = new WeakMap<
	BusSkims,
	{ car: object; perKm: number; rows: Map<number, Float64Array> }
>();

/**
 * The share of the drivers from district `from` to each district who still drive, after the
 * bus takes its share; null when no line serves `from`, which leaves every driver in the car.
 */
export function carFactors(world: World, from: number): Float64Array | null {
	let skims = busSkims(world);
	if (skims === null || from < 0 || from >= skims.count) return null;
	let car = travelSkims(world);
	let perKm = weekCarPerKm(world);
	let cached = CAR_FACTORS.get(skims);
	if (cached === undefined || cached.car !== car || cached.perKm !== perKm) {
		cached = { car, perKm, rows: new Map() };
		CAR_FACTORS.set(skims, cached);
	}
	let known = cached.rows.get(from);
	if (known !== undefined) return known.length === 0 ? null : known;
	let row = from * skims.count;
	let factors = new Float64Array(skims.count).fill(1);
	let served = false;
	for (let to = 0; to < skims.count; to++) {
		let bus = skims.minutes[row + to] ?? Infinity;
		if (!Number.isFinite(bus)) continue;
		let carried = weekService(world)[skims.line[row + to] ?? -1]?.carried ?? 1;
		let share =
			carried * busShare(bus, car.minutes[from]?.[to] ?? Infinity, car.km[from]?.[to] ?? 0, perKm);
		factors[to] = 1 - share;
		served = served || share > 0;
	}
	let result = served ? factors : new Float64Array(0);
	cached.rows.set(from, result);
	return served ? factors : null;
}

/**
 * Travel minutes from `from` to `to` as commuting by the cheaper of car and bus feels: the car's
 * minutes, less what the bus saves in generalised minutes where it is cheaper.
 */
export function cheaperMinutes(
	skims: BusSkims | null,
	from: number,
	to: number,
	car: { minutes: number; km: number; perKm: number },
): number {
	if (skims === null) return car.minutes;
	let bus = skims.minutes[from * skims.count + to] ?? Infinity;
	if (!Number.isFinite(bus) || !Number.isFinite(car.minutes)) return car.minutes;
	let driving = car.minutes + (car.km * car.perKm + CAR_TRIP_COST) / VALUE_OF_MINUTE;
	return Math.max(0, Math.min(car.minutes, car.minutes - (driving - bus)));
}
