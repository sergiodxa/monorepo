/**
 * "Suggest a line": finds the corridor where the most drivers would take a bus the city does not
 * run yet, and proposes the line along it that carries the most riders for what it costs, as
 * waypoints the player can accept, move or drop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BusLinePreview } from "./bus-riders";
import type { World } from "./world";

import { peakLeg, previewDemand, previewLine } from "./bus-riders";
import { BUS_VEHICLE, busSkims, carFactors } from "./buses";
import { CAR_SHARE, COMMUTE_DETERRENCE } from "./systems/traffic";
import { TRANSIT_VEHICLES } from "./transit";
import { freeFlowSkims } from "./zones";

/** Buses an hour a suggestion starts from, before it is sized to its riders. */
export const SUGGESTED_FREQUENCY = 6;

/** Rides a day below which a line is not worth suggesting. */
export const MIN_SUGGESTED_RIDERS = 200;

/** Corridors previewed in full; each preview measures the whole bus network once. */
const CANDIDATES = 6;

/**
 * Free-flow minutes between a corridor's ends: below the floor commuters walk, above the ceiling
 * a bus loses to the car on any road.
 */
const CORRIDOR_MINUTES = { min: 2, max: 30 };

/** A proposed line: what to draw and what it would run, cost and carry. */
export interface BusLineSuggestion {
	waypoints: string[];
	frequency: number;
	preview: BusLinePreview;
	/** The districts it joins and the commuters a day still driving between them, both ways. */
	corridor: Corridor;
}

/** A pair of districts and the drivers between them the buses leave on the road. */
export interface Corridor {
	from: number;
	to: number;
	drivers: number;
	/** Free-flow minutes by car between its districts. */
	minutes: number;
}

/**
 * The line to suggest next, or null when no corridor has drivers to win. Every corridor and tie
 * is taken in district order, so the same city always gets the same suggestion. `accept` leaves
 * corridors out before the busiest `candidates` are previewed.
 */
export function suggestLine(
	world: World,
	options: {
		candidates?: number;
		accept?: (corridor: Corridor) => boolean;
		/** Keep the first preview's figures instead of previewing again at the sized frequency. */
		quick?: boolean;
	} = {},
): BusLineSuggestion | null {
	let skims = freeFlowSkims(world);
	let accept = options.accept ?? (() => true);
	let corridors = busiestCorridors(world)
		.filter(accept)
		.slice(0, options.candidates ?? CANDIDATES);
	let best: { suggestion: BusLineSuggestion; worth: number } | null = null;
	for (let corridor of corridors) {
		let from = skims.districts[corridor.from]?.node;
		let to = skims.districts[corridor.to]?.node;
		if (from == null || to == null) continue;
		let sizedLine = sized(world, [from, to], options.quick ?? false);
		if (sizedLine === null) continue;
		let suggestion = { ...sizedLine, corridor };
		let worth = suggestion.preview.ridersPerDay / Math.max(1, suggestion.preview.monthly.total);
		if (best === null || worth > best.worth) best = { suggestion, worth };
	}
	return best?.suggestion ?? null;
}

/**
 * The pairs of districts no line joins yet with the most driving, as drivers times minutes both
 * ways, so a long busy corridor outranks a short one; each district ends one corridor at most.
 */
function busiestCorridors(world: World): Corridor[] {
	let demand = previewDemand(world);
	let count = demand.productions.length;
	let trips = Array.from({ length: count }, (_, from) => tripsFrom(demand, from));
	let served = busSkims(world);
	let corridors: Corridor[] = [];
	for (let from = 0; from < count; from++) {
		let leaving = carFactors(world, from);
		for (let to = from + 1; to < count; to++) {
			let minutes = demand.minutes[from]?.[to] ?? Infinity;
			if (minutes < CORRIDOR_MINUTES.min || minutes > CORRIDOR_MINUTES.max) continue;
			if (Number.isFinite(served?.minutes[from * count + to] ?? Infinity)) continue;
			let returning = carFactors(world, to);
			let drivers =
				(trips[from]?.[to] ?? 0) * (leaving?.[to] ?? 1) +
				(trips[to]?.[from] ?? 0) * (returning?.[from] ?? 1);
			if (drivers > 0) corridors.push({ from, to, drivers: drivers * CAR_SHARE, minutes });
		}
	}
	corridors.sort(
		(a, b) => b.drivers * b.minutes - a.drivers * a.minutes || a.from - b.from || a.to - b.to,
	);
	let used = new Set<number>();
	let chosen: Corridor[] = [];
	for (let corridor of corridors) {
		if (chosen.length >= CANDIDATES * 4) break;
		if (used.has(corridor.from) || used.has(corridor.to)) continue;
		used.add(corridor.from);
		used.add(corridor.to);
		chosen.push(corridor);
	}
	return chosen;
}

/** Commuters a working day from district `from` to every district, by the gravity model. */
function tripsFrom(demand: ReturnType<typeof previewDemand>, from: number): number[] {
	let production = demand.productions[from] ?? 0;
	let weights = demand.columns.map((column, to) => {
		let weight = column * Math.exp(-COMMUTE_DETERRENCE * (demand.minutes[from]?.[to] ?? Infinity));
		return Number.isFinite(weight) ? weight : 0;
	});
	let sum = weights.reduce((a, b) => a + b, 0);
	return weights.map((weight) => (production > 0 && sum > 0 ? (production * weight) / sum : 0));
}

/**
 * The line through `waypoints` at the frequency that seats the riders it would draw at the
 * suggested frequency, at least 2 an hour; null when it cannot run or carries too few to suggest.
 * A `quick` sizing keeps the figures of the first preview, so it costs one preview.
 */
function sized(
	world: World,
	waypoints: string[],
	quick: boolean,
): Omit<BusLineSuggestion, "corridor"> | null {
	let first = previewLine(world, { waypoints, frequency: SUGGESTED_FREQUENCY });
	if (typeof first === "string" || first.wanted < MIN_SUGGESTED_RIDERS) return null;
	let capacity = TRANSIT_VEHICLES[BUS_VEHICLE]?.capacity ?? 1;
	let peak = peakLeg(first.wanted);
	let frequency = Math.min(20, Math.max(2, Math.ceil(peak / capacity)));
	if (frequency === SUGGESTED_FREQUENCY || quick) {
		return { waypoints, frequency, preview: first.preview };
	}
	let resized = previewLine(world, { waypoints, frequency });
	if (typeof resized === "string" || resized.preview.ridersPerDay < MIN_SUGGESTED_RIDERS)
		return null;
	return { waypoints, frequency, preview: resized.preview };
}
