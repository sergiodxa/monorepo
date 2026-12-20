/**
 * Transit lines as data and the arithmetic of running them: how long a round trip takes, how
 * many vehicles a frequency needs, what riders wait and pay, and how crowding feels. Buses and
 * trains share it; the weekly travel model reads it as two more modes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toCentavos } from "./money";

/** A rider waits half a headway on average when vehicles come at even intervals. */
export const WAIT_SHARE_OF_HEADWAY = 0.5;

/** Minutes a vehicle stands at each stop to board and alight. */
export const DWELL_MINUTES = 0.5;

/** Minutes a rider counts a change of vehicle as, on top of the wait. */
export const TRANSFER_PENALTY_MINUTES = 5;

/**
 * How much heavier a minute feels for each full load over capacity: at twice capacity a ride
 * feels twice as long. Overloaded lines shed riders to other lines and modes through it.
 */
export const CROWDING_FACTOR = 1;

/** Off-peak service as a share of the peak frequency. */
export const OFF_PEAK_SHARE = 0.5;

/** How a line is run on the ground. */
export type TransitMode = "bus" | "rail";

/** What a ride costs: the same everywhere, or a boarding charge plus a rate per kilometre. */
export type Fare =
	| { kind: "flat"; amount: number }
	| { kind: "distance"; base: number; perKm: number };

/** A vehicle a line runs: what it holds, what it costs and the crew it needs. */
export interface TransitVehicle {
	/** Stable once saves reference it. */
	id: string;
	name: string;
	mode: TransitMode;
	/** Riders, seated and standing. */
	capacity: number;
	/** Purchase price, in currency units. */
	price: number;
	crew: number;
	/** Diesel in litres per km for buses, electricity in kWh per km for electric trains. */
	energyPerKm: number;
	energy: "diesel" | "electricity";
	/** Length in metres, which a station's platform must take. */
	lengthMeters: number;
}

/** The vehicles lines may run; figures are illustrative scenario data. */
export const TRANSIT_VEHICLES: Readonly<Record<string, TransitVehicle>> = {
	"bus-diesel": {
		id: "bus-diesel",
		name: "Diesel bus",
		mode: "bus",
		capacity: 70,
		price: 180_000,
		crew: 1,
		energyPerKm: 0.4,
		energy: "diesel",
		lengthMeters: 12,
	},
	"emu-6": {
		id: "emu-6",
		name: "Six-car electric train",
		mode: "rail",
		capacity: 1_200,
		price: 9_000_000,
		crew: 2,
		energyPerKm: 15,
		energy: "electricity",
		lengthMeters: 120,
	},
};

/** A line as saved: its stops in running order, its service and its fare. */
export interface TransitLine {
	/** "tl-<n>". */
	id: string;
	mode: TransitMode;
	name: string;
	/** The government, authority or contracted operator that runs it. */
	operator: string;
	stops: string[];
	/** Peak vehicles an hour in each direction. */
	frequency: number;
	vehicle: string;
	fare: Fare;
}

/**
 * Minutes for one vehicle to run the line out and back: every leg both ways plus a dwell at each
 * stop it serves in each direction.
 *
 * @param legMinutes Running minutes between consecutive stops, in order.
 */
export function cycleMinutes(legMinutes: ReadonlyArray<number>, dwell = DWELL_MINUTES): number {
	let running = legMinutes.reduce((sum, minutes) => sum + minutes, 0);
	return 2 * (running + (legMinutes.length + 1) * dwell);
}

/** Vehicles a line needs in service to keep `frequency` an hour on a `cycle`-minute round trip. */
export function vehiclesNeeded(cycle: number, frequency: number): number {
	if (frequency <= 0 || cycle <= 0) return 0;
	return Math.ceil((cycle * frequency) / 60 - 1e-9);
}

/** The frequency `fleet` vehicles sustain on a `cycle`-minute round trip, capped at `wanted`. */
export function sustainableFrequency(fleet: number, cycle: number, wanted: number): number {
	if (cycle <= 0) return wanted;
	return Math.min(wanted, (Math.max(0, fleet) * 60) / cycle);
}

/** Average minutes a rider waits at a stop; a line with no service is never boarded. */
export function waitMinutes(frequency: number): number {
	return frequency > 0 ? (WAIT_SHARE_OF_HEADWAY * 60) / frequency : Infinity;
}

/** Riders an hour a line carries past one point in one direction. */
export function lineCapacity(frequency: number, vehicle: TransitVehicle): number {
	return Math.max(0, frequency) * vehicle.capacity;
}

/** How long a ride of `minutes` feels to riders on a leg carrying `load` against `capacity`. */
export function crowdedMinutes(
	minutes: number,
	load: number,
	capacity: number,
	factor = CROWDING_FACTOR,
): number {
	if (capacity <= 0) return load > 0 ? Infinity : minutes;
	return load > capacity ? minutes * (1 + factor * (load / capacity - 1)) : minutes;
}

/** What one ride of `km` kilometres costs, in centavos. */
export function fareFor(fare: Fare, km: number): number {
	if (fare.kind === "flat") return toCentavos(fare.amount);
	return toCentavos(fare.base + fare.perKm * Math.max(0, km));
}

/**
 * Vehicle-hours a line runs in a day: the peak fleet for the peak hours, and the off-peak fleet,
 * at `offPeakShare` of the frequency, for the rest. Crew wages and energy are paid on them.
 */
export function vehicleHoursPerDay(
	cycle: number,
	frequency: number,
	peakHours: number,
	offPeakHours: number,
	offPeakShare = OFF_PEAK_SHARE,
): number {
	return (
		vehiclesNeeded(cycle, frequency) * peakHours +
		vehiclesNeeded(cycle, frequency * offPeakShare) * offPeakHours
	);
}
