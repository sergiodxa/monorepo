/**
 * A scripted player that keeps up with the city's demand: it zones a new street block when a
 * market has no lot left, adds water and power before development stalls on them, and opens
 * schools and clinics as residents go unserved, relaying any full line in a larger design. It
 * spends only what leaves a year of upkeep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { ZoneName } from "~/app/services/simulation/catalog";
import type { Command } from "~/app/services/simulation/commands";
import type { LotBlock } from "~/app/services/simulation/diagnostics";
import type { Simulation } from "~/app/services/simulation/engine";
import type { Point, Rect } from "~/app/services/simulation/geometry";
import type { StepRejection } from "~/app/services/simulation/opening";
import type { UtilityStats } from "~/app/services/simulation/types";

import { MONTH } from "~/app/services/simulation/calendar";
import { ROAD, ZONE } from "~/app/services/simulation/catalog";
import {
	buildRoad,
	buildWatersidePump,
	lotsBeside,
	starterLayout,
} from "~/app/services/simulation/layouts";
import { figuresOf } from "~/app/services/simulation/technology";
import { networkKind } from "~/app/services/simulation/utility-networks";

/** The street grid's spacing: a six-tile block and its street. */
const BLOCK_PITCH = 7;

/** The share of a utility's supply the player keeps in use before adding a plant. */
const UTILITY_HEADROOM = 0.85;

/** Pupils or care units left unserved before the player opens another school or clinic. */
const UNSERVED_PUPILS = 60;
const UNSERVED_CARE = 120;

/** Residents or jobs of demand the player zones one more block for in a month. */
const DEMAND_PER_BLOCK = 100;

/** Most blocks the player zones for one market in a month. */
const MAX_BLOCKS_PER_MONTH = 6;

/** Months of the city's upkeep the player keeps in the treasury after paying for a building. */
const RESERVE_MONTHS = 12;

/** Which plant a well-run player builds for power. */
export type PowerChoice = "diesel" | "solar";

/** How a well-run player plays. */
export interface WellRunOptions {
	/** The plant it adds when power runs short; solar falls back to diesel when unavailable. */
	power?: PowerChoice;
}

/** The market each zone's development report answers, and the zone a new block gets. */
const ZONE_FOR_MARKET: Readonly<Record<string, ZoneName>> = {
	housing: "residential",
	retail: "commercial",
	industry: "industrial",
};

/**
 * Plays one month for the city: reads the reports development, utilities and services left, and
 * makes at most one move of each kind it can afford. Each refusal comes back as a rejection.
 */
export function playMonth(sim: Simulation, options: WellRunOptions = {}): StepRejection[] {
	let rejections: StepRejection[] = [];
	let stats = sim.world.data.stats;
	let reports = sim.world.diagnostics.development;
	let blocked = (reason: LotBlock) =>
		reports.some((report) => (report.survey?.blocked[reason] ?? 0) > 0 && report.demand > 0);

	if (short(stats.water) || blocked("water")) {
		if (affords(sim, "waterPump")) {
			let pump = buildWatersidePump(sim);
			if (isFailure(pump)) rejections.push(refusal("water pump", pump.error));
		}
	}
	if (short(stats.electricity) || blocked("electricity")) {
		let plant = options.power === "solar" && available(sim, "solar") ? "solar" : "generator";
		if (affords(sim, plant)) place(sim, plant, rejections);
	}
	relayFullLines(sim, rejections);
	let education = stats.education;
	if (education.unmet.unreached + education.unmet.full > UNSERVED_PUPILS) {
		if (staffed(sim, "school") && affords(sim, "school")) place(sim, "school", rejections);
	}
	let primary = stats.healthcare.byKind?.primary;
	if (primary !== undefined && primary.unreached + primary.full > UNSERVED_CARE) {
		if (staffed(sim, "clinic") && affords(sim, "clinic")) place(sim, "clinic", rejections);
	}
	for (let report of reports) {
		let zone = ZONE_FOR_MARKET[report.market];
		if (zone === undefined || report.zone !== zone) continue;
		let survey = report.survey;
		if (survey === null || report.demand <= 0 || survey.open > 0) continue;
		let waiting = Object.keys(survey.blocked).filter(
			(reason) => reason !== "no-road" && reason !== "site",
		);
		if (waiting.length > 0) continue;
		let blocks = Math.min(MAX_BLOCKS_PER_MONTH, Math.ceil(report.demand / DEMAND_PER_BLOCK));
		for (let block = 0; block < blocks; block++) zoneBlock(sim, zone, rejections);
	}
	return rejections;
}

/**
 * Whether a utility needs another plant: some demand already goes unmet, or what is drawn has
 * reached the share of supply the player keeps in use.
 */
function short(utility: UtilityStats): boolean {
	return utility.satisfaction < 1 || utility.demand > utility.supply * UTILITY_HEADROOM;
}

/**
 * Relays every segment the last solve found full in the next larger design of its network, so
 * plants the player added reach the city instead of queuing behind one main.
 */
function relayFullLines(sim: Simulation, rejections: StepRejection[]) {
	for (let report of sim.world.diagnostics.utilities) {
		let kind = networkKind(report.utility);
		for (let component of report.components) {
			for (let id of component.full) {
				let segment = sim.world.data.utilities[report.utility].segments[id];
				let current = kind.designs.find((design) => design.id === segment?.design);
				let next = kind.designs.find((design) => design.capacity > (current?.capacity ?? 0));
				if (segment === undefined || next === undefined) continue;
				let command: Command = {
					type: "upgrade-line",
					actor: sim.player,
					network: report.utility,
					segment: id,
					design: next.id,
				};
				let relaid = sim.execute(command);
				if (isFailure(relaid)) rejections.push(refusal(`relay ${id}`, relaid.error));
			}
		}
	}
}

/** Advances `sim` by `months`, playing each month as a well-run player. */
export function playMonths(
	sim: Simulation,
	months: number,
	options: WellRunOptions = {},
): StepRejection[] {
	let rejections: StepRejection[] = [];
	for (let month = 0; month < months; month++) {
		sim.advanceTo(sim.world.data.time + MONTH);
		rejections.push(...playMonth(sim, options));
	}
	return rejections;
}

/** Whether the player's treasury covers `type`'s cost and still holds a year of upkeep. */
function affords(sim: Simulation, type: string): boolean {
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account;
	if (account === undefined) return false;
	let upkeep = 0;
	for (let building of world.buildings()) {
		if (building.owner !== account) continue;
		upkeep += figuresOf(building, world.content).monthlyUpkeep;
	}
	let cost = figuresOf({ type }, world.content);
	let reserve = (upkeep + cost.monthlyUpkeep) * RESERVE_MONTHS;
	return world.balance(account) / 100 >= cost.constructionCost + reserve;
}

/**
 * Whether the city's `type` buildings give at least half the service their figures promise, so
 * a service short of qualified staff gets them before the player opens another to share them.
 */
function staffed(sim: Simulation, type: "school" | "clinic"): boolean {
	let world = sim.world;
	let nominal = 0;
	for (let building of world.buildings()) {
		if (building.type !== type) continue;
		let capabilities = figuresOf(building, world.content).capabilities;
		nominal += type === "school" ? (capabilities.education ?? 0) : (capabilities.primaryCare ?? 0);
	}
	let capacity =
		type === "school"
			? world.data.stats.education.capacity
			: (world.data.stats.healthcare.byKind?.primary.treated ?? 0);
	return nominal === 0 || capacity >= nominal / 2;
}

/** Whether the player could place `type` anywhere: its technology is known and it is in the pack. */
function available(sim: Simulation, type: string): boolean {
	return findLot(sim, type) !== null;
}

/** Places `type` on the free lot beside a street nearest the city's centre. */
export function place(sim: Simulation, type: string, rejections: StepRejection[]) {
	let lot = findLot(sim, type);
	if (lot === null) {
		rejections.push({ step: type, code: "no-lot", message: `No lot fits a ${type}` });
		return;
	}
	let placed = sim.execute(placement(sim, type, lot));
	if (isFailure(placed)) rejections.push(refusal(type, placed.error));
}

/**
 * The lot beside a street, nearest the city's origin, that the construction rules accept for
 * `type`, preferring land no zone claims so public buildings leave developers' lots alone.
 */
function findLot(sim: Simulation, type: string): Point | null {
	let figures = sim.world.content.buildings[type];
	if (figures === undefined) return null;
	let { transport } = sim.world.layers;
	let origin = starterLayout(sim).origin;
	let roads: Point[] = [];
	for (let y = 0; y < transport.height; y++) {
		for (let x = 0; x < transport.width; x++) {
			if (transport.get({ x, y }) !== ROAD.none) roads.push({ x, y });
		}
	}
	roads.sort(
		(a, b) =>
			Math.abs(a.x - origin.x) +
			Math.abs(a.y - origin.y) -
			(Math.abs(b.x - origin.x) + Math.abs(b.y - origin.y)),
	);
	let zoned: Point | null = null;
	for (let road of roads) {
		for (let lot of lotsBeside(road, figures.width, figures.height)) {
			if (isFailure(sim.preview(placement(sim, type, lot)))) continue;
			let area = { ...lot, width: figures.width, height: figures.height };
			if (!zonedAlready(sim, area)) return lot;
			zoned ??= lot;
		}
		if (zoned !== null) return zoned;
	}
	return zoned;
}

/** The command that places `type` with its corner at `lot`. */
function placement(sim: Simulation, type: string, lot: Point): Command {
	return { type: "place-building", actor: sim.player, building: type, ...lot };
}

/**
 * Zones the unzoned block of the street grid nearest the city's origin for `zone`, laying the
 * four streets around it first; a block the zone command refuses is skipped for the next one.
 */
function zoneBlock(sim: Simulation, zone: ZoneName, rejections: StepRejection[]) {
	let origin = starterLayout(sim).origin;
	let x0 = origin.x + 1;
	let y0 = origin.y;
	let { width, height } = sim.world.data.config;
	let cells: Array<{ column: number; row: number }> = [];
	let columns = Math.floor((width - x0) / BLOCK_PITCH);
	let rows = Math.floor(height / BLOCK_PITCH);
	for (let column = -Math.floor(x0 / BLOCK_PITCH); column < columns; column++) {
		for (let row = -rows; row < rows; row++) cells.push({ column, row });
	}
	cells.sort(
		(a, b) =>
			Math.abs(a.column) + Math.abs(a.row + 0.5) - (Math.abs(b.column) + Math.abs(b.row + 0.5)),
	);
	for (let { column, row } of cells) {
		let left = x0 + column * BLOCK_PITCH;
		let top = y0 + row * BLOCK_PITCH;
		let area = { x: left + 1, y: top + 1, width: BLOCK_PITCH - 1, height: BLOCK_PITCH - 1 };
		if (!sim.world.layers.zoning.inBounds(area) || zonedAlready(sim, area)) continue;
		let command: Command = { type: "zone", actor: sim.player, zone, area };
		if (isFailure(sim.preview(command))) continue;
		let right = left + BLOCK_PITCH;
		let bottom = top + BLOCK_PITCH;
		let streets: Array<[Point, Point]> = [
			[
				{ x: left, y: top },
				{ x: right, y: top },
			],
			[
				{ x: left, y: bottom },
				{ x: right, y: bottom },
			],
			[
				{ x: left, y: top },
				{ x: left, y: bottom },
			],
			[
				{ x: right, y: top },
				{ x: right, y: bottom },
			],
		];
		for (let [from, to] of streets) buildRoad(sim, from, to);
		let zoned = sim.execute(command);
		if (isFailure(zoned)) rejections.push(refusal(`zone ${zone}`, zoned.error));
		return;
	}
}

/** Whether any tile of `area` already carries a zone. */
function zonedAlready(sim: Simulation, area: Rect): boolean {
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (sim.world.layers.zoning.get({ x, y }) !== ZONE.none) return true;
		}
	}
	return false;
}

/** A refused move as plain data a report can print. */
function refusal(step: string, error: { code: string; message: string }): StepRejection {
	return { step, code: error.code, message: error.message };
}
