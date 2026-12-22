/**
 * The bus lines' week and month. At each week's start it buys the buses lines need, freezes the
 * service traffic reads that week and counts each line's riders; at each month's end its
 * operator pays crews, fuel and maintenance and collects the fares. A city without lines skips it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { World } from "../world";

import { adviseCorridor, transitReport } from "../bus-advice";
import { bookedMonth, commuteDemand, peakLeg, ridersOf, roomFor } from "../bus-riders";
import {
	BUS_VEHICLE,
	busKmPerDay,
	busSkims,
	fleetNeeded,
	freezeService,
	loadOf,
	peakDelay,
	replaceService,
	SERVICE_DAYS_PER_MONTH,
} from "../buses";
import { DAY, HOUR, MONTH, WEEK } from "../calendar";
import { buyFuel } from "../fuel-purchases";
import { toCentavos } from "../money";
import { TRANSIT_VEHICLES } from "../transit";

/** When in each month the transport advisor looks for a corridor: noon on its second day. */
export const CORRIDOR_HOUR = DAY + 12 * HOUR;

/** Freezes a week's bus service as it begins, and settles each line's month. */
export const transit: System = {
	name: "transit",
	interval: HOUR,
	owns: ["transit"],
	phases: {
		/** At a week's start, before traffic assigns it, buys buses and freezes the service. */
		allocate({ world }) {
			if (world.data.transit === undefined || world.data.time % WEEK !== 0) return;
			startWeek(world);
		},
		/**
		 * At a month's end, pays each line's running costs and collects its fares; at noon on the
		 * month's second day, clear of the month's and week's busiest hour, the transport advisor
		 * looks for a corridor worth a new line. Each day it reports the lines' week, so a game
		 * loaded mid-week hears its complaints by the next morning.
		 */
		settle({ world }) {
			if (world.data.time % MONTH === 0 && world.data.transit !== undefined) {
				settleMonth(world);
			}
			if (world.data.time % MONTH === CORRIDOR_HOUR) adviseCorridor(world);
			if (world.data.transit !== undefined && world.data.time % DAY === 0) {
				world.report("transit", transitReport(world));
			}
		},
	},
};

/**
 * Buys the buses each line lacks for its frequency at today's road times, as far as its
 * operator can pay, then freezes the week's service and counts each line's riders on it.
 */
export function startWeek(world: World) {
	let transit = world.data.transit;
	if (transit === undefined) return;
	let price = toCentavos(TRANSIT_VEHICLES[BUS_VEHICLE]?.price ?? 0);
	freezeService(world);
	for (let running of transit.service) {
		let line = transit.lines[running.line];
		if (line === undefined) continue;
		let short = fleetNeeded(running.cycle, line.frequency) - line.fleet;
		let operator = world.data.governments[line.operator];
		if (short <= 0 || operator === undefined || price <= 0) continue;
		let paid = world.transfer(
			operator.account,
			world.data.city.external,
			short * price,
			"transit-vehicles",
		);
		line.fleet += Math.floor(paid / price);
	}
	freezeService(world);
	let riders = countRiders(world);
	let counted = new Map(
		transit.service.map((running, index) => [
			running.line,
			{
				carried: riders.carried[index] ?? 0,
				wanted: riders.wanted[index] ?? 0,
				load: loadOf(peakLeg(riders.wanted[index] ?? 0), running.frequency),
				cycle: running.cycle,
			},
		]),
	);
	for (let line of Object.values(transit.lines)) {
		let week = counted.get(line.id);
		let ridersPerDay = Math.round(week?.carried ?? 0);
		let wanted = Math.round(week?.wanted ?? 0);
		let late = week === undefined ? 0 : Math.round(peakDelay(world, line, week.cycle) * 10) / 10;
		let load = week?.load ?? "empty";
		if (
			ridersPerDay === line.ridersPerDay &&
			load === line.load &&
			wanted === (line.wanted ?? 0) &&
			late === (line.late ?? 0)
		) {
			continue;
		}
		line.ridersPerDay = ridersPerDay;
		line.load = load;
		line.wanted = wanted;
		line.late = late;
		world.changes.push({ type: "transit-line", line: structuredClone(line) });
	}
}

/**
 * Each running line's rides a day, after giving each line the share of its riders it has room
 * for, and the riders it would draw with room for all; empty for a city whose lines run nothing.
 */
function countRiders(world: World): { carried: number[]; wanted: number[] } {
	let transit = world.data.transit;
	let skims = busSkims(world);
	if (transit === undefined || skims === null) return { carried: [], wanted: [] };
	let demand = commuteDemand(world);
	let wanted = ridersOf(world, transit.service, skims, demand);
	let room = roomFor(transit.service, wanted);
	replaceService(
		world,
		transit.service.map((running, index) => ({ ...running, carried: room[index] ?? 1 })),
	);
	return { carried: ridersOf(world, transit.service, skims, demand), wanted };
}

/**
 * Books each line's month: crews' wages to households, fuel at the pump, maintenance to outside
 * suppliers, and fares from households to the operator, at the week's service and riders.
 */
export function settleMonth(world: World) {
	let transit = world.data.transit;
	if (transit === undefined) return;
	let { households, external } = world.data.city;
	let service = new Map(transit.service.map((running) => [running.line, running]));
	for (let line of Object.values(transit.lines)) {
		let operator = world.data.governments[line.operator];
		if (operator === undefined) continue;
		let month = bookedMonth(world, line, service.get(line.id));
		let account = operator.account;
		world.transfer(households, account, month.fares, "transit-fares");
		world.transfer(account, households, month.crew, "transit-wages");
		world.transfer(account, external, month.maintenance, "transit-maintenance");
		world.transfer(account, external, month.renewal, "transit-vehicles");
		let running = service.get(line.id);
		let litres = running === undefined ? 0 : fuelLitres(running.frequency, running.km);
		let fuel = litres > 0 ? buyFuel(world, account, litres, "transit-fuel") : 0;
		line.lastMonth = { ...month, fuel };
		world.changes.push({ type: "transit-line", line: structuredClone(line) });
	}
}

/** Litres a line burns in a month at `frequency` on a route `km` long. */
function fuelLitres(frequency: number, km: number): number {
	let perKm = TRANSIT_VEHICLES[BUS_VEHICLE]?.energyPerKm ?? 0;
	return busKmPerMonth(frequency, km) * perKm;
}

/** Bus-km a month at `frequency` on a route `km` long. */
function busKmPerMonth(frequency: number, km: number): number {
	return busKmPerDay(frequency, km) * SERVICE_DAYS_PER_MONTH;
}
