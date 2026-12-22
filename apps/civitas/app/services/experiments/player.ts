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
import { elevationAt } from "~/app/services/simulation/elevation";
import { parcelsOnOffer } from "~/app/services/simulation/land-sales";
import {
	buildRoad,
	buildWatersidePump,
	lotsBeside,
	starterLayout,
} from "~/app/services/simulation/layouts";
import { figuresOf } from "~/app/services/simulation/technology";
import { networkKind } from "~/app/services/simulation/utility-networks";
import { firmWaterShare } from "~/app/services/simulation/water-sources";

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

/** Most plants or water sources the player adds for one utility in a month. */
const MAX_SOURCES_PER_MONTH = 6;

/** The smallest water source's daily output, so a month's count covers the shortfall. */
const SMALLEST_WATER_SOURCE = 80;

/** The share of its capacity a well must still yield for the player to sink another. */
const MIN_WELL_YIELD = 0.5;

/** Months of the city's upkeep the player keeps in the treasury after paying for a building. */
const RESERVE_MONTHS = 12;

/** Which plant a well-run player builds for power. */
export type PowerChoice = "diesel" | "solar";

/** How a well-run player plays. */
export interface WellRunOptions {
	/** The plant it adds when power runs short; solar falls back to diesel when unavailable. */
	power?: PowerChoice;
	/** Whether it opens schools and clinics, so a run can measure a city without them. */
	services?: boolean;
	/** Whether it adds water sources, so a run can measure a city that neglects its water. */
	water?: boolean;
	/**
	 * Whether it opens an institute from 5,000 residents and a university from 30,000, so a run
	 * can measure what higher education does to a city; off unless asked.
	 */
	higherEducation?: boolean;
}

/** The residents from which a player opening higher education builds each kind. */
const HIGHER_FROM: ReadonlyArray<{ type: string; residents: number }> = [
	{ type: "institute", residents: 5_000 },
	{ type: "university", residents: 30_000 },
];

/**
 * The density tier new blocks get by city size: low streets for a town, medium for a city,
 * high once it passes the larger mark, as a planner zones for the city it expects.
 */
const TIER_BY_RESIDENTS: ReadonlyArray<{ below: number; tier: string }> = [
	{ below: 3_000, tier: "low" },
	{ below: 20_000, tier: "medium" },
	{ below: 250_000, tier: "high" },
	{ below: Infinity, tier: "skyscraper" },
];

/** The tallest tier the player raises a block to; developers build towers only where they pay. */
const HIGHEST_RAISED_TIER = "skyscraper";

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

	if ((options.water ?? true) && (short(stats.water) || blocked("water"))) {
		let count = sourcesNeeded(stats.water, firmWater(sim), SMALLEST_WATER_SOURCE);
		for (let source = 0; source < count; source++) {
			if (!addWaterSource(sim, rejections)) break;
		}
	}
	if (short(stats.electricity) || blocked("electricity")) {
		let plant = options.power === "solar" && available(sim, "solar") ? "solar" : "generator";
		let output = figuresOf({ type: plant }, sim.world.content).capabilities.electricityProduction;
		let count = sourcesNeeded(stats.electricity, stats.electricity.supply, output ?? 1);
		for (let built = 0; built < count && affords(sim, plant); built++) {
			if (!placeWithStreets(sim, plant, rejections)) break;
		}
	}
	relayFullLines(sim, rejections);
	let education = stats.education;
	let services = options.services ?? true;
	if (services && education.unmet.unreached + education.unmet.full > UNSERVED_PUPILS) {
		if (staffed(sim, "school") && affords(sim, "school")) place(sim, "school", rejections);
	}
	if (options.higherEducation === true) openHigherEducation(sim, rejections);
	let primary = stats.healthcare.byKind?.primary;
	if (services && primary !== undefined && primary.unreached + primary.full > UNSERVED_CARE) {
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
		for (let block = 0; block < blocks; block++) zoneMore(sim, zone, rejections);
	}
	return rejections;
}

/**
 * How many sources of `output` the player adds this month: enough to bring `supply` back to the
 * headroom it keeps over demand, at least one, at most `MAX_SOURCES_PER_MONTH`.
 */
function sourcesNeeded(utility: UtilityStats, supply: number, output: number): number {
	let missing = utility.demand / UTILITY_HEADROOM - supply;
	return Math.min(MAX_SOURCES_PER_MONTH, Math.max(1, Math.ceil(missing / output)));
}

/** The water the city can count on through a dry month: imports and each source's firm share. */
function firmWater(sim: Simulation): number {
	let world = sim.world;
	let share = firmWaterShare(world);
	let supply = world.data.config.connections.waterImport;
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		supply +=
			(figuresOf(building, world.content).capabilities.waterProduction ?? 0) * share(building);
	}
	return supply;
}

/**
 * Adds one water source: a river pump while the river's dry-month allowance has room, then a
 * pump on the coast, then a well while the aquifer still yields. Whether it built one.
 */
export function addWaterSource(sim: Simulation, rejections: StepRejection[]): boolean {
	let world = sim.world;
	let share = firmWaterShare(world);
	let pumps = world.buildings().filter((building) => building.type === "waterPump");
	let riverFull = pumps.some((pump) => share(pump) < 1);
	if (!riverFull && affords(sim, "waterPump") && !isFailure(buildWatersidePump(sim))) return true;
	if (affords(sim, "waterPump") && !isFailure(buildWatersidePump(sim, { coast: true }))) {
		return true;
	}
	let well = world.buildings().find((building) => building.type === "well");
	if (well !== undefined && share(well) < MIN_WELL_YIELD) {
		rejections.push({
			step: "well",
			code: "aquifer-low",
			message: "The aquifer yields too little",
		});
		return false;
	}
	if (!affords(sim, "well")) return false;
	return placeWithStreets(sim, "well", rejections);
}

/**
 * Whether a utility needs another plant: some demand already goes unmet, or what is drawn has
 * reached the share of supply the player keeps in use.
 */
function short(utility: UtilityStats): boolean {
	return utility.satisfaction < 1 || utility.demand > utility.supply * UTILITY_HEADROOM;
}

/** Opens the first institute and university the city is large enough for and can afford. */
function openHigherEducation(sim: Simulation, rejections: StepRejection[]) {
	let residents = sim.world.data.stats.population;
	for (let { type, residents: from } of HIGHER_FROM) {
		if (residents < from) continue;
		if (sim.world.buildings().some((building) => building.type === type)) continue;
		if (affords(sim, type)) place(sim, type, rejections);
	}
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
	let cost = figuresOf({ type }, world.content);
	let reserve = (monthlyUpkeep(sim, account) + cost.monthlyUpkeep) * RESERVE_MONTHS;
	return world.balance(account) / 100 >= cost.constructionCost + reserve;
}

/** The monthly upkeep `account`'s buildings ask, in currency units. */
function monthlyUpkeep(sim: Simulation, account: string): number {
	let upkeep = 0;
	for (let building of sim.world.buildings()) {
		if (building.owner === account) upkeep += figuresOf(building, sim.world.content).monthlyUpkeep;
	}
	return upkeep;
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
 * Places `type` beside a street, first laying the streets of an empty block for it when no
 * street has a lot left, so plants keep finding room as the city fills. Whether it placed one.
 */
export function placeWithStreets(
	sim: Simulation,
	type: string,
	rejections: StepRejection[],
): boolean {
	let lot = findLot(sim, type);
	if (lot === null && layEmptyBlock(sim)) lot = findLot(sim, type);
	if (lot === null) {
		rejections.push({ step: type, code: "no-lot", message: `No lot fits a ${type}` });
		return false;
	}
	let placed = sim.execute(placement(sim, type, lot));
	if (isFailure(placed)) rejections.push(refusal(type, placed.error));
	return !isFailure(placed);
}

/**
 * Lays the four streets of the empty block nearest the city's origin, leaving it unzoned for
 * public buildings; whether it found one.
 */
function layEmptyBlock(sim: Simulation): boolean {
	for (let { left, top } of blockCells(sim)) {
		let area = { x: left + 1, y: top + 1, width: BLOCK_PITCH - 1, height: BLOCK_PITCH - 1 };
		if (!sim.world.layers.zoning.inBounds(area) || zonedAlready(sim, area)) continue;
		if (occupied(sim, area) || streeted(sim, left, top)) continue;
		if (!joinsStreets(sim, left, top)) continue;
		for (let [from, to] of blockStreets(left, top)) buildRoad(sim, from, to);
		return true;
	}
	return false;
}

/**
 * Whether the block cell at `left`, `top` joins the city's streets: a corner already on a street,
 * and every corner within a road's climb of it, so the block's streets can never stand apart
 * from the town, as on low ground below a bluff.
 */
function joinsStreets(sim: Simulation, left: number, top: number): boolean {
	let { transport } = sim.world.layers;
	let corners = blockStreets(left, top).map(([from]) => from);
	corners.push({ x: left + BLOCK_PITCH, y: top + BLOCK_PITCH });
	if (!corners.every((corner) => transport.inBounds(corner))) return false;
	let joined = corners.find((corner) => transport.get(corner) !== ROAD.none);
	if (joined === undefined) return false;
	let climb = sim.world.data.config.roadMaxClimb;
	let base = elevationAt(sim.world, joined);
	return corners.every((corner) => Math.abs(elevationAt(sim.world, corner) - base) <= climb);
}

/** Whether a building stands on any tile of `area`. */
function occupied(sim: Simulation, area: Rect): boolean {
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (sim.world.buildingAt({ x, y }) !== undefined) return true;
		}
	}
	return false;
}

/** Whether the block cell at `left`, `top` already has all four corners on a street. */
function streeted(sim: Simulation, left: number, top: number): boolean {
	let { transport } = sim.world.layers;
	let corners = [
		{ x: left, y: top },
		{ x: left + BLOCK_PITCH, y: top },
		{ x: left, y: top + BLOCK_PITCH },
		{ x: left + BLOCK_PITCH, y: top + BLOCK_PITCH },
	];
	return corners.every(
		(corner) => transport.inBounds(corner) && transport.get(corner) !== ROAD.none,
	);
}

/** The four streets around the block cell at `left`, `top`. */
function blockStreets(left: number, top: number): Array<[Point, Point]> {
	let right = left + BLOCK_PITCH;
	let bottom = top + BLOCK_PITCH;
	return [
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
 * Gives `zone` room for one more block: a new block at the tier the city's size calls for, or,
 * when no land is left to zone, the nearest block of that zone raised one tier. Whether it did.
 */
export function zoneMore(sim: Simulation, zone: ZoneName, rejections: StepRejection[]): boolean {
	if (zoneBlock(sim, zone, rejections)) return true;
	if (buyNearestParcel(sim, rejections) && zoneBlock(sim, zone, rejections)) return true;
	return raiseBlock(sim, zone, rejections);
}

/** The share of a parcel's ground that must be land before the player buys it to build on. */
const MIN_LAND_SHARE = 0.5;

/**
 * Buys the parcel on offer nearest the starter town that the treasury pays for with its reserve
 * kept, so a city out of room inside its limits spreads outward as a city on an open map does;
 * whether it bought one. A parcel mostly under water is passed over.
 */
function buyNearestParcel(sim: Simulation, rejections: StepRejection[]): boolean {
	let world = sim.world;
	let government = world.data.governments[world.data.player.government];
	if (government === undefined) return false;
	let tile = world.data.config.tileSizeMeters ** 2;
	let offers = parcelsOnOffer(world, government).filter(
		(parcel) => parcel.area >= parcel.tiles.length * tile * MIN_LAND_SHARE,
	);
	if (offers.length === 0) return false;
	let origin = starterLayout(sim).origin;
	let distance = ({ bounds }: { bounds: Rect }) =>
		Math.hypot(bounds.x + bounds.width / 2 - origin.x, bounds.y + bounds.height / 2 - origin.y);
	offers.sort((a, b) => distance(a) - distance(b));
	let reserve = monthlyUpkeep(sim, government.account) * RESERVE_MONTHS * 100;
	for (let parcel of offers) {
		if (world.balance(government.account) - parcel.price < reserve) continue;
		let bought = sim.execute({ type: "buy-land", actor: sim.player, parcel: parcel.id });
		if (!isFailure(bought)) return true;
		rejections.push(refusal(`buy ${parcel.id}`, bought.error));
	}
	rejections.push({
		step: "buy-land",
		code: "reserve",
		message: "No parcel on offer leaves the treasury its reserve",
	});
	return false;
}

/** The density tier a new block gets for the city's residents today. */
function tierForCity(sim: Simulation): string {
	let residents = sim.world.data.stats.population;
	return TIER_BY_RESIDENTS.find((step) => residents < step.below)?.tier ?? "low";
}

/** The block cells around the starter town, nearest first, as zoning and raising both walk them. */
function blockCells(sim: Simulation): Array<{ left: number; top: number }> {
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
	return cells.map(({ column, row }) => ({
		left: x0 + column * BLOCK_PITCH,
		top: y0 + row * BLOCK_PITCH,
	}));
}

/**
 * Raises the nearest block zoned `zone` below the highest raised tier by one tier, so a city
 * out of land grows upward; whether a block was raised.
 */
function raiseBlock(sim: Simulation, zone: ZoneName, rejections: StepRejection[]): boolean {
	let densities = sim.world.content.densities;
	let ceiling = densities.findIndex((tier) => tier.id === HIGHEST_RAISED_TIER);
	let code = ZONE[zone];
	for (let { left, top } of blockCells(sim)) {
		let area = { x: left + 1, y: top + 1, width: BLOCK_PITCH - 1, height: BLOCK_PITCH - 1 };
		if (!sim.world.layers.zoning.inBounds(area)) continue;
		let centre = { x: area.x + 2, y: area.y + 2 };
		if (sim.world.layers.zoning.get(centre) !== code) continue;
		let tier = sim.world.layers.density.get(centre);
		let next = densities[tier + 1];
		if (tier >= ceiling || next === undefined) continue;
		let command: Command = { type: "set-density", actor: sim.player, area, density: next.id };
		let raised = sim.execute(command);
		if (isFailure(raised)) {
			rejections.push(refusal(`raise ${zone}`, raised.error));
			continue;
		}
		return true;
	}
	return false;
}

/**
 * Zones the unzoned block of the street grid nearest the city's origin for `zone`, laying the
 * four streets around it first, at the tier the city's size calls for; a block the zone command
 * refuses is skipped for the next. Whether it zoned one.
 */
function zoneBlock(sim: Simulation, zone: ZoneName, rejections: StepRejection[]): boolean {
	for (let { left, top } of blockCells(sim)) {
		let area = { x: left + 1, y: top + 1, width: BLOCK_PITCH - 1, height: BLOCK_PITCH - 1 };
		if (!sim.world.layers.zoning.inBounds(area) || zonedAlready(sim, area)) continue;
		if (occupied(sim, area) || !joinsStreets(sim, left, top)) continue;
		let command: Command = {
			type: "zone",
			actor: sim.player,
			zone,
			area,
			density: tierForCity(sim),
		};
		if (isFailure(sim.preview(command))) continue;
		for (let [from, to] of blockStreets(left, top)) buildRoad(sim, from, to);
		let zoned = sim.execute(command);
		if (isFailure(zoned)) rejections.push(refusal(`zone ${zone}`, zoned.error));
		return true;
	}
	return false;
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
