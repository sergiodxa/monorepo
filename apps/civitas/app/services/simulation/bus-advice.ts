/**
 * What the transport advisor hears about buses: lines that leave riders at stops, run empty or
 * crawl at the peak, and the corridor where a new line is clearly worth it. Each figure comes
 * from saved line and corridor state, so a game loaded mid-week reports exactly what it ran.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BusLineSuggestion } from "./bus-suggestion";
import type { Message } from "./messages";
import type { BusLine, BusService, CorridorAdvice, TransitState } from "./types";
import type { World } from "./world";

import { peakLeg } from "./bus-riders";
import { suggestLine } from "./bus-suggestion";
import { BUS_VEHICLE, DEPOT_TYPE, FULL_LOAD, fleetNeeded } from "./buses";
import { message } from "./messages";
import { neighbourhoodAt } from "./neighbourhoods";
import { TRANSIT_VEHICLES } from "./transit";
import { districts } from "./zones";

/** Share of a line's riders left at its stops from which riders complain it runs full. */
const STRANDED_SHARE = 0.1;

/** Least minutes the peak must add to a round trip before riders call a line late. */
const LATE_MINUTES = 10;

/** Share of a round trip the peak must add before riders call a line late. */
const LATE_SHARE = 0.2;

/** The peak load a line's buses should run at when the advisor counts the buses it could drop. */
const TRIMMED_LOAD = 0.6;

/** Growth in a proposed corridor's drivers before the advisor proposes it again. */
const REPROPOSE_GROWTH = 1.5;

/** One line's week as riders tell it. */
export interface LineAdvice {
	/** "7", or "7 - Centro" for a line the player named. */
	line: string;
	riders: number;
	/** Rides a day left at its stops. */
	stranded: number;
	/** Buses it would add to carry everyone, or could drop and still seat its riders. */
	buses: number;
	full: boolean;
	empty: boolean;
	/** Minutes the peak adds to its round trip, when riders call it late; 0 otherwise. */
	late: number;
}

/** The bus lines' week for the advisor, and the corridor proposed for a new line. */
export interface TransitReport {
	lines: LineAdvice[];
	corridor: { from: string; to: string; drivers: number; minutes: number } | null;
}

/** Why the advisor has no line to propose when the player asks. */
export type NoCorridor = "no-depot" | "too-small" | "all-served";

/** The number riders call a line by; a line saved before numbering keeps the number in its id. */
export function lineNumber(line: BusLine): number {
	return line.number ?? Number(line.id.replace(/^\D+/, ""));
}

/** A line as riders name it: its number, then the player's name for it when it has one. */
export function lineLabel(line: BusLine): string {
	let number = String(lineNumber(line));
	let name = line.name;
	return name === undefined || name === "" || name === line.id ? number : `${number} - ${name}`;
}

/** The number a newly drawn line takes: one past the highest any line has. */
export function nextLineNumber(transit: TransitState | undefined): number {
	let lines = Object.values(transit?.lines ?? {});
	return lines.reduce((highest, line) => Math.max(highest, lineNumber(line)), 0) + 1;
}

/** Each line's week and the open corridor, read from what the city saved. */
export function transitReport(world: World): TransitReport {
	let transit = world.data.transit;
	if (transit === undefined) return { lines: [], corridor: null };
	let service = new Map(transit.service.map((running) => [running.line, running]));
	let lines = Object.values(transit.lines)
		.sort((a, b) => lineNumber(a) - lineNumber(b) || a.id.localeCompare(b.id))
		.map((line) => adviceFor(line, service.get(line.id)));
	let corridor = transit.corridor;
	return {
		lines,
		corridor:
			corridor === undefined
				? null
				: {
						from: districtName(world, corridor.from),
						to: districtName(world, corridor.to),
						drivers: Math.round(corridor.drivers),
						minutes: Math.round(corridor.minutes),
					},
	};
}

/** One line's complaints from its last week, with the buses that would answer them. */
function adviceFor(line: BusLine, running: BusService | undefined): LineAdvice {
	let riders = line.ridersPerDay;
	let wanted = Math.max(riders, line.wanted ?? riders);
	let stranded = Math.round(wanted - riders);
	let capacity = TRANSIT_VEHICLES[BUS_VEHICLE]?.capacity ?? 1;
	let cycle = running?.cycle ?? 0;
	let full = line.load === "full" && stranded > riders * STRANDED_SHARE;
	let empty = line.load === "empty" && riders > 0;
	let buses = 0;
	if (full) {
		let frequency = Math.ceil(peakLeg(wanted) / (capacity * FULL_LOAD));
		buses = Math.max(1, fleetNeeded(cycle, frequency) - line.fleet);
	} else if (empty) {
		let frequency = Math.max(1, Math.ceil(peakLeg(riders) / (capacity * TRIMMED_LOAD)));
		buses = Math.max(0, line.fleet - fleetNeeded(cycle, frequency));
	}
	let late = line.late ?? 0;
	let lateLimit = Math.max(LATE_MINUTES, cycle * LATE_SHARE);
	return {
		line: lineLabel(line),
		riders,
		stranded,
		buses,
		full,
		empty,
		late: late > lateLimit ? Math.round(late) : 0,
	};
}

/**
 * The neighbourhood a district's road hub stands in, so riders name a place; empty for land no
 * neighbourhood has claimed yet.
 */
function districtName(world: World, index: number): string {
	let district = districts(world)[index];
	let node = district?.node == null ? undefined : world.data.roads.nodes[district.node];
	if (node === undefined) return "";
	return neighbourhoodAt(world, node)?.name ?? "";
}

/** The week's bus complaints and the open corridor, as catalogue messages. */
export function explainTransit(report: TransitReport): Message[] {
	let messages: Message[] = [];
	if (report.corridor !== null) messages.push(message("transit.corridor", { ...report.corridor }));
	for (let line of report.lines) {
		let { riders, buses } = line;
		if (line.full) {
			messages.push(
				message("transit.line-full", { line: line.line, riders: line.stranded, buses }),
			);
		}
		if (line.empty)
			messages.push(message("transit.line-empty", { line: line.line, riders, buses }));
		if (line.late > 0) {
			messages.push(message("transit.line-late", { line: line.line, minutes: line.late }));
		}
	}
	return messages;
}

/** The key a corridor is remembered by once proposed. */
function corridorKey(from: number, to: number): string {
	return `${from}-${to}`;
}

/**
 * Proposes a line for the corridor the city most needs, once a month: the open proposal stays
 * until a line serves it, and a corridor proposed before comes back only once its drivers grow
 * by half. Only the busiest corridor still in the running is sized, so a month's check costs at
 * most two previews; a town with no corridor that fills a line hears nothing.
 */
export function adviseCorridor(world: World) {
	let transit = world.data.transit;
	if (transit?.corridor !== undefined && !served(world, transit.corridor)) return;
	let suggestion = suggestLine(world, {
		candidates: 1,
		quick: true,
		accept: (corridor) => {
			let proposed = transit?.proposed?.[corridorKey(corridor.from, corridor.to)];
			return proposed === undefined || corridor.drivers >= proposed * REPROPOSE_GROWTH;
		},
	});
	if (transit === undefined && suggestion === null) return;
	let state = (world.data.transit ??= { lines: {}, service: [] });
	if (suggestion === null) {
		if (state.corridor !== undefined) closeCorridor(world, state);
		return;
	}
	let corridor = adviceOf(suggestion);
	state.proposed = {
		...state.proposed,
		[corridorKey(corridor.from, corridor.to)]: suggestion.corridor.drivers,
	};
	state.corridor = corridor;
	world.changes.push({ type: "transit-corridor", corridor: structuredClone(corridor) });
}

/** Whether a line now joins the corridor's districts, which closes the proposal. */
function served(world: World, corridor: CorridorAdvice): boolean {
	let lines = Object.values(world.data.transit?.lines ?? {});
	let hub = (index: number) => districts(world)[index]?.node ?? null;
	let from = hub(corridor.from);
	let to = hub(corridor.to);
	return lines.some((line) => {
		let stops = new Set(line.stops);
		return (
			(from !== null && stops.has(from) && to !== null && stops.has(to)) ||
			line.waypoints.join() === corridor.waypoints.join()
		);
	});
}

/** Closes the open proposal, as served or dismissed; the corridor stays remembered. */
export function closeCorridor(world: World, transit: TransitState) {
	delete transit.corridor;
	world.changes.push({ type: "transit-corridor", corridor: null });
}

/**
 * A suggestion as the advisor keeps it, its drivers being the riders a day the line would take
 * out of their cars, since a bus draws every rider from the drivers.
 */
function adviceOf(suggestion: BusLineSuggestion): CorridorAdvice {
	let { corridor } = suggestion;
	return {
		from: corridor.from,
		to: corridor.to,
		drivers: suggestion.preview.ridersPerDay,
		minutes: corridor.minutes,
		waypoints: [...suggestion.waypoints],
		frequency: suggestion.frequency,
	};
}

/**
 * Why no line is worth proposing when the player asks: no depot to run one from, every busy
 * corridor already served, or no corridor busy enough to fill one.
 */
export function noCorridorReason(world: World): NoCorridor {
	let depot = world.buildings().some((building) => building.type === DEPOT_TYPE);
	if (!depot) return "no-depot";
	let lines = Object.keys(world.data.transit?.lines ?? {}).length;
	return lines > 0 ? "all-served" : "too-small";
}
