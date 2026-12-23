/**
 * How long each district's residents take to get to work: the commuters the gravity model sends
 * from each home district, split between car, bus and walking or cycling as traffic and the buses
 * split them, averaged one way. Residents' opinion of their commute reads it once a week.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CommuteDemand } from "./bus-riders";
import type { World } from "./world";

import { commuteDemand } from "./bus-riders";
import {
	ACTIVE_PACES,
	activeMinutes,
	busShare,
	busSkims,
	everyoneRides,
	walkerShare,
	weekCarPerKm,
	weekService,
} from "./buses";
import { congestion } from "./congestion";
import { COMMUTE_DETERRENCE } from "./systems/traffic";
import { calibrated, carShareAt } from "./traffic-model";
import { districtOf, districts, travelSkims } from "./zones";

/** A car's pace on the streets of a trip within one district, in km/h. */
export const LOCAL_CAR_KMH = 25;

/** Minutes a driver spends beyond the road: walking to the car, and parking and walking at work. */
export const CAR_TERMINAL_MINUTES = 5;

/** A district's average commute one way, in minutes, overall and by how its commuters travel. */
export interface DistrictCommute {
	district: number;
	residents: number;
	/** Door to door by the clock, averaged over every commuter. */
	minutes: number;
	/**
	 * Of those minutes, the ones congestion adds to drivers' trips over empty roads, averaged
	 * over every commuter: the minutes people resent most.
	 */
	jammed: number;
	/** The share of the district's commuters whose trip to another district no bus line serves. */
	noBus: number;
	/** Average minutes of the commuters each way of travelling takes; 0 where none use it. */
	byMode: { car: number; bus: number; walk: number };
	/** The share of the district's commuters each way of travelling takes. */
	shares: { car: number; bus: number; walk: number };
}

/** Commutes per world, kept for the minute and city state they were measured at. */
const COMMUTES = new WeakMap<World, { at: string; commutes: DistrictCommute[] }>();

/**
 * Each district's average one-way commute door to door by the clock, for the districts with
 * residents who work in the city, in district order: drivers' congested road minutes and
 * `CAR_TERMINAL_MINUTES`, and bus riders' walks, wait and ride on the trip they choose.
 */
export function commuteMinutes(world: World): DistrictCommute[] {
	let at = `${world.data.time}:${world.revision}:${world.workforceRevision}`;
	let kept = COMMUTES.get(world);
	if (kept?.at === at) return kept.commutes;
	let commutes = measureCommutes(world, commuteDemand(world));
	COMMUTES.set(world, { at, commutes });
	return commutes;
}

/** Sums of trips and trip-minutes by way of travelling, for one home district. */
interface Tally {
	car: number;
	bus: number;
	walk: number;
	carMinutes: number;
	busMinutes: number;
	walkMinutes: number;
	jammed: number;
	/** Drivers' minutes on empty roads, over which the city's delay is spread when calibrated. */
	carFree: number;
	noBus: number;
}

/** Averages each district's commuters' minutes over the jobs the gravity model sends them to. */
function measureCommutes(world: World, demand: CommuteDemand): DistrictCommute[] {
	let car = travelSkims(world);
	let bus = busSkims(world);
	let service = weekService(world);
	let perKm = weekCarPerKm(world);
	let everyone = everyoneRides(world) ? 1 : 0;
	let residents = residentsByDistrict(world);
	let localKm = withinDistrictKm(world);
	let count = demand.productions.length;
	let tallies: Array<{ district: number; tally: Tally }> = [];
	for (let from = 0; from < count; from++) {
		let production = demand.productions[from] ?? 0;
		if (production <= 0) continue;
		let weights = demand.columns.map((column, to) => {
			let weight =
				column * Math.exp(-COMMUTE_DETERRENCE * (demand.minutes[from]?.[to] ?? Infinity));
			return Number.isFinite(weight) ? weight : 0;
		});
		let sum = weights.reduce((a, b) => a + b, 0);
		if (sum <= 0) continue;
		let tally: Tally = {
			car: 0,
			bus: 0,
			walk: 0,
			carMinutes: 0,
			busMinutes: 0,
			walkMinutes: 0,
			jammed: 0,
			carFree: 0,
			noBus: 0,
		};
		for (let to = 0; to < count; to++) {
			let trips = (weights[to] ?? 0) / sum;
			if (trips <= 0) continue;
			let km = to === from ? localKm : (car.km[from]?.[to] ?? Infinity);
			let driving =
				to === from ? (localKm / LOCAL_CAR_KMH) * 60 : (car.minutes[from]?.[to] ?? Infinity);
			if (!Number.isFinite(km) || !Number.isFinite(driving)) continue;
			let free = to === from ? driving : (car.free[from]?.[to] ?? driving);
			let riding = bus === null ? Infinity : (bus.minutes[from * count + to] ?? Infinity);
			let line = bus === null ? -1 : (bus.line[from * count + to] ?? -1);
			let carried = service[line]?.carried ?? 1;
			let share = to === from ? 0 : carried * busShare(riding, driving, km, perKm);
			if (to !== from && line < 0) tally.noBus += trips;
			let carShare = carShareAt(world, km);
			let drivers = trips * carShare * (1 - share);
			tally.car += drivers;
			tally.carMinutes += drivers * (driving + CAR_TERMINAL_MINUTES);
			tally.jammed += drivers * Math.max(0, driving - free);
			tally.carFree += drivers * free;
			let riders = trips * carShare * share;
			for (let pace of ACTIVE_PACES) {
				let people = trips * (1 - carShare) * pace.share;
				let boarding = to === from ? 0 : everyone * carried * walkerShare(riding, km, pace.kmh);
				riders += people * boarding;
				tally.walk += people * (1 - boarding);
				tally.walkMinutes += people * (1 - boarding) * activeMinutes(km, pace.kmh);
			}
			tally.bus += riders;
			tally.busMinutes += riders > 0 ? riders * (bus?.real[from * count + to] ?? 0) : 0;
		}
		tallies.push({ district: from, tally });
	}
	if (calibrated(world)) spreadDelay(tallies, congestion(world).ratio);
	let commutes: DistrictCommute[] = [];
	for (let { district: from, tally } of tallies) {
		let total = tally.car + tally.bus + tally.walk;
		if (total <= 0) continue;
		commutes.push({
			district: from,
			residents: residents[from] ?? 0,
			minutes: (tally.carMinutes + tally.busMinutes + tally.walkMinutes) / total,
			jammed: tally.jammed / total,
			noBus: tally.noBus / total,
			byMode: {
				car: tally.car > 0 ? tally.carMinutes / tally.car : 0,
				bus: tally.bus > 0 ? tally.busMinutes / tally.bus : 0,
				walk: tally.walk > 0 ? tally.walkMinutes / tally.walk : 0,
			},
			shares: { car: tally.car / total, bus: tally.bus / total, walk: tally.walk / total },
		});
	}
	return commutes;
}

/**
 * Replaces each district's jam minutes with its part of the delay the peak's flows put on every
 * driver, `ratio` minutes driven per free minute: half by its minutes on empty roads, half by its
 * jams on its best routes, so the commute figure adds up to what the roads carry.
 */
function spreadDelay(tallies: ReadonlyArray<{ tally: Tally }>, ratio: number) {
	let free = tallies.reduce((sum, { tally }) => sum + tally.carFree, 0);
	let skimmed = tallies.reduce((sum, { tally }) => sum + tally.jammed, 0);
	if (free <= 0) return;
	let delay = Math.max(0, ratio - 1) * free;
	for (let { tally } of tallies) {
		let byFree = tally.carFree / free;
		let byJams = skimmed > 0 ? tally.jammed / skimmed : byFree;
		let jammed = (delay * (byFree + byJams)) / 2;
		tally.carMinutes += jammed - tally.jammed;
		tally.jammed = jammed;
	}
}

/** Residents per district, by where their homes stand. */
function residentsByDistrict(world: World): number[] {
	let residents = Array.from({ length: districts(world).length }, () => 0);
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		let district = districtOf(world, building);
		residents[district] = (residents[district] ?? 0) + building.residents;
	}
	return residents;
}

/**
 * The road km of a commute that stays in its district: two thirds of the district's side, the
 * average distance between two points of a square along a street grid.
 */
function withinDistrictKm(world: World): number {
	let side = world.layers.transport.chunkSize * world.data.config.tileSizeMeters;
	return (2 / 3) * (side / 1000);
}
