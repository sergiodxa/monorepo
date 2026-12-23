/**
 * Who rides the buses: each district's commuters spread over the city's jobs by the same gravity
 * model traffic uses, the drivers among them weighing each line against the car. It counts every
 * line's rides a day, and previews a line before it is drawn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BusLoad, BusSkims, LineMonth, Route } from "./buses";
import type { Message } from "./messages";
import type { BusLine, BusService } from "./types";
import type { World } from "./world";

import {
	ACTIVE_PACES,
	BUS_VEHICLE,
	busShare,
	districtsNear,
	everyoneRides,
	fleetNeeded,
	fareIn,
	legMinutes,
	lineCycle,
	lineMonth,
	loadOf,
	measureBusSkims,
	routeThrough,
	routeTraffic,
	stopsAlong,
	walkerShare,
	weekCarPerKm,
} from "./buses";
import { message } from "./messages";
import { toCentavos } from "./money";
import { CAR_SHARE, COMMUTE_DETERRENCE, PEAK_HOUR_SHARE } from "./systems/traffic";
import { gravityColumns } from "./traffic-run";
import { TRANSIT_VEHICLES } from "./transit";
import { districtOf, freeFlowSkims, travelSkims } from "./zones";

/** The share of a line's peak riders one way who ride its busiest leg. */
export const BUSIEST_LEG_SHARE = 0.6;

/** What a line drawn as proposed would run, cost and carry. */
export interface BusLinePreview {
	route: string[];
	stops: string[];
	/** One way. */
	km: number;
	cycleMinutes: number;
	/** Buses it needs at the peak. */
	buses: number;
	/** Centavos for the buses bought with it. */
	purchase: number;
	/** Centavos a month, crew wages included. */
	monthly: { crew: number; fuel: number; maintenance: number; renewal: number; total: number };
	/** Centavos a month in fares, expected. */
	fares: number;
	/** What the operator pays beyond the fares a month, in centavos; negative is a surplus. */
	subsidy: number;
	ridersPerDay: number;
	/** How full its buses would run at the peak: the cue to change its frequency. */
	load: BusLoad;
	/** Its segments in running order, marked where traffic slows its buses. */
	segments: Array<{ id: string; congested: boolean }>;
	/** The depot its buses would be kept at, once a command has chosen it. */
	depot?: string;
	/** Why nobody would ride it, present when it would carry no one a day. */
	unused?: Message;
}

/** The commuters each district sends to work in the city, and each district's gravity weight. */
export interface CommuteDemand {
	productions: number[];
	columns: number[];
	minutes: ReadonlyArray<ReadonlyArray<number>>;
}

/**
 * Commuters who live and work in the city, by home district, spread over jobs by the gravity
 * model at free-flow times, as traffic spreads them.
 */
export function commuteDemand(world: World): CommuteDemand {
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
	let local = Math.max(0, filled - world.data.stats.inboundCommuters);
	let productions = homes.map((value) => (residents > 0 ? (value / residents) * local : 0));
	let attractions = jobs.map((value) => (filled > 0 ? (value / filled) * local : 0));
	let columns = gravityColumns(productions, attractions, skims.minutes, COMMUTE_DETERRENCE);
	return { productions, columns, minutes: skims.minutes };
}

/** The commute demand previews read, kept for the minute and city state it was worked out at. */
const PREVIEW_DEMAND = new WeakMap<World, { at: string; demand: CommuteDemand }>();

/**
 * The commute demand for previewing lines: worked out once per minute and change to the city, so
 * a player drawing a line pays for the gravity model once, not on every click.
 */
export function previewDemand(world: World): CommuteDemand {
	let at = `${world.data.time}:${world.revision}:${world.workforceRevision}`;
	let kept = PREVIEW_DEMAND.get(world);
	if (kept?.at === at) return kept.demand;
	let demand = commuteDemand(world);
	PREVIEW_DEMAND.set(world, { at, demand });
	return demand;
}

/**
 * Rides a working day on each line of `service`, both ways: every pair's drivers times the
 * bus's share of them and, where everyone rides, its commuters without a car times their share,
 * counted on the line the trip ends on.
 */
export function ridersOf(
	world: World,
	service: ReadonlyArray<BusService>,
	skims: BusSkims,
	demand: CommuteDemand = commuteDemand(world),
) {
	let riders = service.map(() => 0);
	if (service.length === 0) return riders;
	let car = travelSkims(world);
	let perKm = weekCarPerKm(world);
	let walkers = everyoneRides(world) ? 1 - CAR_SHARE : 0;
	let count = skims.count;
	for (let from = 0; from < count; from++) {
		let production = demand.productions[from] ?? 0;
		if (production <= 0) continue;
		let row = from * count;
		let weights = demand.columns.map(
			(column, to) =>
				column * Math.exp(-COMMUTE_DETERRENCE * (demand.minutes[from]?.[to] ?? Infinity)),
		);
		let sum = weights.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
		if (sum <= 0) continue;
		for (let to = 0; to < count; to++) {
			let line = skims.line[row + to] ?? -1;
			if (line < 0) continue;
			let carried = service[line]?.carried ?? 1;
			let bus = skims.minutes[row + to] ?? Infinity;
			let km = car.km[from]?.[to] ?? Infinity;
			let share = carried * busShare(bus, car.minutes[from]?.[to] ?? Infinity, km, perKm);
			let walking = ACTIVE_PACES.reduce(
				(sum, pace) => sum + pace.share * carried * walkerShare(bus, km, pace.kmh),
				0,
			);
			let trips = (production * (weights[to] ?? 0)) / sum;
			riders[line] = (riders[line] ?? 0) + 2 * trips * (CAR_SHARE * share + walkers * walking);
		}
	}
	return riders;
}

/**
 * The share of its riders each line has room for: its busiest leg is taken to carry
 * `BUSIEST_LEG_SHARE` of its peak hour's riders one way, against its buses' seats and standing room.
 */
export function roomFor(service: ReadonlyArray<BusService>, riders: ReadonlyArray<number>) {
	let capacity = TRANSIT_VEHICLES[BUS_VEHICLE]?.capacity ?? 0;
	return service.map((line, index) => {
		let peak = peakLeg(riders[index] ?? 0);
		let room = line.frequency * capacity;
		return peak > room ? room / peak : 1;
	});
}

/**
 * What a line through `waypoints` at `frequency` would run and carry beside the week's other
 * lines, or the reason it cannot run: a waypoint off the roads, or no road joining two of them.
 * `replacing` names a line the draft stands in for; `wanted` is its riders before room aboard.
 */
export function previewLine(
	world: World,
	draft: { waypoints: ReadonlyArray<string>; frequency: number; replacing?: string },
):
	| { route: Route; stops: string[]; preview: BusLinePreview; wanted: number }
	| "off-network"
	| "unreachable" {
	let { nodes } = world.data.roads;
	if (draft.waypoints.some((id) => !Object.hasOwn(nodes, id))) return "off-network";
	let route = routeThrough(world, draft.waypoints);
	if (route === null) return "unreachable";
	let stops = stopsAlong(world, route);
	let legs = legMinutes(world, route, stops);
	let cycle = lineCycle(legs);
	let buses = fleetNeeded(cycle, draft.frequency);
	let candidate: BusService = {
		line: "draft",
		stops,
		legs,
		route: route.segments,
		frequency: draft.frequency,
		km: route.meters / 1000,
		cycle,
	};
	let others = (world.data.transit?.service ?? []).filter((line) => line.line !== draft.replacing);
	let service = [...others, candidate];
	let skims = measureBusSkims(world, service, fareIn(world));
	let demand = previewDemand(world);
	let wanted = ridersOf(world, service, skims, demand);
	let room = roomFor(service, wanted);
	let carriedService = service.map((line, index) => ({ ...line, carried: room[index] ?? 1 }));
	let ridersPerDay = ridersOf(world, carriedService, skims, demand).at(-1) ?? 0;
	let month = lineMonth(world, {
		frequency: draft.frequency,
		cycle,
		km: candidate.km,
		ridersPerDay,
		fleet: buses,
	});
	let owned =
		draft.replacing === undefined ? 0 : (world.data.transit?.lines[draft.replacing]?.fleet ?? 0);
	let price = TRANSIT_VEHICLES[BUS_VEHICLE]?.price ?? 0;
	let total = month.crew + month.fuel + month.maintenance + month.renewal;
	return {
		route,
		stops,
		wanted: wanted.at(-1) ?? 0,
		preview: {
			route: route.segments,
			stops,
			km: candidate.km,
			cycleMinutes: cycle,
			buses,
			purchase: toCentavos(Math.max(0, buses - owned) * price),
			monthly: {
				crew: month.crew,
				fuel: month.fuel,
				maintenance: month.maintenance,
				renewal: month.renewal,
				total,
			},
			fares: month.fares,
			subsidy: total - month.fares,
			ridersPerDay,
			load: loadOf(peakLeg(wanted.at(-1) ?? 0), draft.frequency),
			segments: routeTraffic(world, route.segments),
			...(Math.round(ridersPerDay) > 0
				? {}
				: { unused: whyUnused(world, stops, demand, skims, service.length - 1) }),
		},
	};
}

/**
 * Why a line at `index` of the skims' service would carry no one, most specific first: no homes
 * or no jobs within a walk of its stops, no trip between two districts it serves, or every trip
 * it serves quicker by the ways people already travel.
 */
function whyUnused(
	world: World,
	stops: ReadonlyArray<string>,
	demand: CommuteDemand,
	skims: BusSkims,
	index: number,
): Message {
	let near = [...districtsNear(world, stops)];
	if (!near.some((district) => (demand.productions[district] ?? 0) > 0)) {
		return message("command.line-unused", { reason: "no-homes" });
	}
	if (!near.some((district) => (demand.columns[district] ?? 0) > 0)) {
		return message("command.line-unused", { reason: "no-jobs" });
	}
	let serves = skims.line.some((line) => line === index);
	return message("command.line-unused", { reason: serves ? "slower" : "no-trips" });
}

/** Riders an hour on a line's busiest leg in the peak direction, from its riders a day. */
export function peakLeg(ridersPerDay: number): number {
	return (ridersPerDay / 2) * PEAK_HOUR_SHARE * BUSIEST_LEG_SHARE;
}

/** A line's month as booked: what it ran and carried at the week's service. */
export function bookedMonth(
	world: World,
	line: BusLine,
	service: BusService | undefined,
): LineMonth {
	if (service === undefined) return { crew: 0, fuel: 0, maintenance: 0, renewal: 0, fares: 0 };
	return lineMonth(world, {
		frequency: service.frequency,
		cycle: service.cycle,
		km: service.km,
		ridersPerDay: line.ridersPerDay,
		fleet: line.fleet,
	});
}
