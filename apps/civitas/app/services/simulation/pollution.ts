/**
 * The city's air and noise: what every building and road segment emits, and the PM2.5, NOx and
 * noise fields those emissions make, kept per world and restamped only for the sources that
 * changed. Fields are derived and never saved; exposures are read from them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FieldTap, KernelWeight, MetrePoint, Wind } from "./environment";
import type { Point } from "./geometry";
import type { RoadSegment } from "./road-graph";
import type { Building } from "./types";
import type { World } from "./world";

import { DAY, HOUR, MONTH, toCalendar } from "./calendar";
import { VEGETATION } from "./catalog";
import {
	AIR_CELL_TILES,
	airKernel,
	airTaps,
	decibels,
	Field,
	noiseLineTaps,
	noisePointTaps,
	soundEnergy,
} from "./environment";
import { GENERATOR_LITRES_PER_KWH } from "./fuel";
import { LITRES_PER_KM } from "./fuel";
import { efficiency } from "./indicators";
import { ROAD_DESIGNS } from "./roads";
import { PEAK_HOUR_SHARE } from "./systems/traffic";
import { capabilitiesOf } from "./technology";
import { BURNING_EMISSIONS, wasteFeed } from "./waste";
import { districtCentre } from "./zones";

/** Regional PM2.5 from beyond the map, µg/m³: an urban background for the metro area. */
export const PM25_BACKGROUND = 14;

/** Regional NOx from beyond the map, µg/m³. */
export const NOX_BACKGROUND = 20;

/** Kilograms of PM2.5 a generator emits per litre of diesel, a non-road engine figure. */
export const GENERATOR_PM25_PER_LITRE = 0.000_8;

/** Kilograms of NOx a generator emits per litre of diesel. */
export const GENERATOR_NOX_PER_LITRE = 0.01;

/** Kilograms of exhaust PM2.5 and NOx per litre a road vehicle burns, by fuel. */
export const VEHICLE_EMISSIONS_PER_LITRE = {
	petrol: { pm25: 0.000_05, nox: 0.004 },
	diesel: { pm25: 0.000_5, nox: 0.008 },
} as const;

/** Kilograms of PM2.5 from brakes and tyres per vehicle-km, electric or not. */
export const WEAR_PM25_PER_KM = 0.000_012;

/** A light vehicle's sound power at 50 km/h, dB(A). */
export const VEHICLE_SOUND_POWER = 103;

/** Vehicles a day a road carries before the first traffic assignment, per lane each way. */
export const DEFAULT_VEHICLES_PER_LANE = 2_000;

/**
 * Vehicles a day passing through on each road design without stopping in the city, which the
 * commuting model leaves out: regional traffic keeps motorways and arterials busy and loud.
 */
export const THROUGH_TRAFFIC_PER_DAY: Readonly<Record<string, number>> = {
	"arterial-6": 8_000,
	"motorway-6": 30_000,
	"motorway-8": 40_000,
};

/** Grams of PM2.5 a square metre of tree canopy takes out of the air in a year. */
export const TREE_DEPOSITION_GRAMS_PER_YEAR = 1;

/**
 * Steps a building's efficiency is rounded to before it scales emissions, so a plant's service
 * wobbling by a point does not restamp its fields every day.
 */
const EFFICIENCY_STEPS = 20;

/** Building categories whose pollution counts as industry's. */
const INDUSTRY_CATEGORIES: ReadonlySet<string> = new Set(["industrial", "power", "port"]);

/** Longest straight piece of road, in tiles, stamped as one noise line around its middle. */
const ROAD_PIECE_TILES = AIR_CELL_TILES * 4;

const HOURS_PER_DAY = 24;

/** Generator litres are rounded to tenths of a litre, so a load that barely moves restamps nothing. */
const LITRE_STEPS = 10;
const DAYS_PER_YEAR = 365;
const GRAMS_PER_KILOGRAM = 1_000;
const REFERENCE_SPEED_KMH = 50;
const SPEED_DECIBELS_PER_DECADE = 30;
const METRES_PER_KM = 1_000;

/** Litres of fuel a source burns in a day, by fuel. */
export interface Litres {
	petrol: number;
	diesel: number;
}

/** What one source puts out in a day at its current operation. */
export interface Emission {
	/** Kilograms of PM2.5. */
	pm25: number;
	/** Kilograms of NOx. */
	nox: number;
	/** Sound energy, 10^(dB/10) of its sound power; 0 for a silent source. */
	sound: number;
}

/** Where pollution comes from, as land values and the page explain it. */
export type SourceKind = "traffic" | "industry" | "other";

/** Every source kind, in the order a breakdown lists them. */
export const SOURCE_KINDS: ReadonlyArray<SourceKind> = ["traffic", "industry", "other"];

/** One kind of source's contribution, cell by cell, above the regional background. */
export interface SourceFields {
	pm25: Field;
	nox: Field;
	/** Sound energy, 10^(dB/10). */
	noise: Field;
}

/**
 * The city's air and noise, cell by cell: each source kind's contribution, and the PM2.5 trees
 * and parks take out. Read totals with `exposureInCell`.
 */
export interface Pollution {
	sources: Record<SourceKind, SourceFields>;
	trees: Field;
}

/** Where a source stamps and how much, kept so the same taps can be taken off again. */
interface Stamp {
	key: string;
	source: SourceKind;
	/** Each cell the source releases air pollution from, with its share of the kilograms. */
	air: { cells: Array<{ cellX: number; cellY: number; share: number }>; pm25: number; nox: number };
	noise:
		| { kind: "point"; cellX: number; cellY: number; sound: number }
		| { kind: "line"; pieces: Array<{ from: MetrePoint; to: MetrePoint }>; perMetre: number };
}

/** A world's fields and the stamps on them, for the wind and trees they were built for. */
interface State {
	pollution: Pollution;
	wind: string;
	kernel: KernelWeight[];
	windSpeed: number;
	/** The vegetation revision and park ids the trees were counted for. */
	greenery: string;
	trees: Map<number, number>;
	stamps: Map<string, Placed>;
	/** Counts updates, so a stamp no source renewed in the latest one is known to be gone. */
	generation: number;
	/** The air for the wind it is turning to, filled a slice an hour while the old one shows. */
	pending: PendingAir | null;
}

/** Air fields spread down one wind, with the trees' deposition for it. */
interface Air {
	wind: string;
	kernel: KernelWeight[];
	windSpeed: number;
	fields: Record<SourceKind, { pm25: Field; nox: Field }>;
	trees: Field;
}

/** Air being built for a new wind, and the sources already spread onto it. */
interface PendingAir extends Air {
	done: Set<string>;
}

/** How long the air takes to turn to a new month's wind, spread a slice an hour. */
export const AIR_TURN_MINUTES = DAY;

/**
 * A stamp on the fields with what it was built from, so a source whose emissions and place held
 * keeps its stamp untouched. A road's place is its own tile list, which a road edit replaces.
 */
interface Placed {
	stamp: Stamp;
	emission: Emission;
	source: SourceKind;
	cellX: number;
	cellY: number;
	via: ReadonlyArray<Point> | null;
	/** The latest update whose sources included this one. */
	generation: number;
}

const STATES = new WeakMap<World, State>();

/**
 * Diesel a generator burns a day for the energy it delivers: its rating, scaled by its service
 * and by the share of the city's supply that load takes; 0 for a building that burns none.
 * Stands in until the fuel model publishes the output the network dispatches to each generator.
 */
export function generatorLitresPerDay(world: World, building: Building): number {
	let type = world.content.buildings[building.type];
	if (!type?.requires?.includes("diesel-generation")) return 0;
	let rating = capabilitiesOf(building, world.content).electricityProduction ?? 0;
	let { supply, demand } = world.data.stats.electricity;
	let load = supply > 0 ? Math.min(1, demand / supply) : 0;
	let kwh = rating * efficiency(building, world.content) * load * HOURS_PER_DAY;
	return Math.round(kwh * GENERATOR_LITRES_PER_KWH * LITRE_STEPS) / LITRE_STEPS;
}

/**
 * Vehicles a day on a segment, both ways: the through traffic its design carries, plus the
 * weekly peak-hour flow scaled to the day, or a default per lane before traffic is assigned.
 */
export function vehiclesPerDay(world: World, segment: RoadSegment): number {
	let through = THROUGH_TRAFFIC_PER_DAY[segment.design] ?? 0;
	if (world.data.stats.commuteCarKm === undefined) {
		let lanes = ROAD_DESIGNS[segment.design]?.lanesPerDirection ?? 1;
		return through + DEFAULT_VEHICLES_PER_LANE * lanes;
	}
	return through + (segment.flow / PEAK_HOUR_SHARE) * 2;
}

/**
 * Fuel the vehicles on a segment burn a day. Stands in until the fuel model publishes each
 * segment's use: every vehicle runs on petrol.
 */
export function roadLitresPerDay(world: World, segment: RoadSegment): Litres {
	let km = (vehiclesPerDay(world, segment) * segmentMetres(world, segment)) / METRES_PER_KM;
	return { petrol: km * LITRES_PER_KM, diesel: 0 };
}

/** What a building emits today, scaled by how much of it is working. */
export function buildingEmission(world: World, building: Building): Emission {
	let share = Math.round(efficiency(building, world.content) * EFFICIENCY_STEPS) / EFFICIENCY_STEPS;
	if (share === 0) return { pm25: 0, nox: 0, sound: 0 };
	let capabilities = capabilitiesOf(building, world.content);
	let litres = generatorLitresPerDay(world, building);
	let burning = share * wasteFeed(world, building, capabilities);
	return {
		pm25: (capabilities.pm25 ?? 0) * burning + litres * GENERATOR_PM25_PER_LITRE,
		nox: (capabilities.nox ?? 0) * burning + litres * GENERATOR_NOX_PER_LITRE,
		sound: capabilities.soundPower === undefined ? 0 : soundEnergy(capabilities.soundPower) * share,
	};
}

/**
 * What a road segment's traffic emits today: exhaust by fuel, wear for every vehicle, and sound
 * energy per metre of road from the vehicles passing at its design speed.
 */
export function segmentEmission(world: World, segment: RoadSegment): Emission {
	let vehicles = vehiclesPerDay(world, segment);
	if (vehicles <= 0 || segment.outage !== undefined) return { pm25: 0, nox: 0, sound: 0 };
	let litres = roadLitresPerDay(world, segment);
	let km = (vehicles * segmentMetres(world, segment)) / METRES_PER_KM;
	let { petrol, diesel } = VEHICLE_EMISSIONS_PER_LITRE;
	let speed = ROAD_DESIGNS[segment.design]?.speedKmh ?? REFERENCE_SPEED_KMH;
	let perVehicle =
		VEHICLE_SOUND_POWER + SPEED_DECIBELS_PER_DECADE * Math.log10(speed / REFERENCE_SPEED_KMH);
	let perMetre = vehicles / HOURS_PER_DAY / (speed * METRES_PER_KM);
	return {
		pm25: litres.petrol * petrol.pm25 + litres.diesel * diesel.pm25 + km * WEAR_PM25_PER_KM,
		nox: litres.petrol * petrol.nox + litres.diesel * diesel.nox,
		sound: soundEnergy(perVehicle) * perMetre,
	};
}

/**
 * The world's fields, brought up to date: rebuilt when the trees changed, the air spread again
 * when the month's wind did, and otherwise restamped only where a source's emissions or place
 * changed. A restored world reads exactly what the running one did.
 */
export function pollutionOf(world: World): Pollution {
	let state = STATES.get(world);
	let { windSpeed, windFrom } = world.data.weather;
	let wind = windKey(windSpeed, windFrom);
	let greenery = `${world.vegetationRevision}:${parksOf(world).join(",")}`;
	if (state === undefined) {
		state = freshState(world, greenery, windSpeed, windFrom);
		STATES.set(world, state);
	} else if (state.greenery !== greenery) {
		regreen(world, state, greenery);
	}
	if (state.wind !== wind) {
		let pending = state.pending?.wind === wind ? state.pending : null;
		if (pending === null) blowAgain(world, state, windSpeed, windFrom);
		else {
			spreadPending(state, pending, Infinity);
			install(state, pending);
		}
		state.pending = null;
	}
	let generation = ++state.generation;
	for (let building of world.buildings()) {
		let emission = buildingEmission(world, building);
		if (emission.pm25 === 0 && emission.nox === 0 && emission.sound === 0) continue;
		let cell = cellOf({
			x: building.x + Math.floor(building.width / 2),
			y: building.y + Math.floor(building.height / 2),
		});
		let category = world.content.buildings[building.type]?.category;
		let source: SourceKind = INDUSTRY_CATEGORIES.has(category ?? "") ? "industry" : "other";
		let key = `b:${building.id}`;
		let placed = state.stamps.get(key);
		if (placed !== undefined && placedAs(placed, emission, source, cell.x, cell.y, null)) {
			placed.generation = generation;
			continue;
		}
		let stamp = pointStamp(key, source, cell, emission);
		place(world, state, placed, {
			stamp,
			emission,
			source,
			cellX: cell.x,
			cellY: cell.y,
			via: null,
			generation,
		});
	}
	for (let [district, tonnes] of Object.entries(world.data.waste?.burning ?? {})) {
		let emission = {
			pm25: tonnes * BURNING_EMISSIONS.pm25,
			nox: tonnes * BURNING_EMISSIONS.nox,
			sound: 0,
		};
		let cell = cellOf(districtCentre(world, Number(district)));
		let key = `w:${district}`;
		let placed = state.stamps.get(key);
		if (placed !== undefined && placedAs(placed, emission, "other", cell.x, cell.y, null)) {
			placed.generation = generation;
			continue;
		}
		let stamp = pointStamp(key, "other", cell, emission);
		place(world, state, placed, {
			stamp,
			emission,
			source: "other",
			cellX: cell.x,
			cellY: cell.y,
			via: null,
			generation,
		});
	}
	let tile = world.data.config.tileSizeMeters;
	for (let segment of Object.values(world.data.roads.segments)) {
		let emission = segmentEmission(world, segment);
		if (emission.pm25 === 0 && emission.nox === 0 && emission.sound === 0) continue;
		let key = `r:${segment.id}`;
		let placed = state.stamps.get(key);
		if (placed !== undefined && placedAs(placed, emission, "traffic", 0, 0, segment.via)) {
			placed.generation = generation;
			continue;
		}
		let stamp = lineStamp(key, segment.via, tile, emission);
		let source: SourceKind = "traffic";
		place(world, state, placed, {
			stamp,
			emission,
			source,
			cellX: 0,
			cellY: 0,
			via: segment.via,
			generation,
		});
	}
	for (let [key, placed] of state.stamps) {
		if (placed.generation === generation) continue;
		applyStamp(world, state, placed.stamp, -1);
		if (state.pending?.done.delete(key)) applyAir(state.pending, placed.stamp, -1);
		state.stamps.delete(key);
	}
	return state.pollution;
}

/**
 * Spreads the air for next month's wind a slice an hour through the month's last
 * `AIR_TURN_MINUTES`, so the month that begins switches to a map already whole and no hour pays
 * for the whole map. The month's wind is the scenario's normal, known ahead. Run hourly.
 */
export function turnAir(world: World) {
	let into = MONTH - (world.data.time % MONTH);
	if (into > AIR_TURN_MINUTES) return;
	let { climate } = world.data.config;
	let next = climate.months[toCalendar(world.data.time).month % 12] ?? climate.months[0];
	if (next === undefined) return;
	let state = STATES.get(world);
	if (state === undefined) {
		pollutionOf(world);
		state = STATES.get(world);
	}
	let wind = windKey(next.windSpeed, next.windFrom);
	if (state === undefined || state.wind === wind) return;
	if (state.pending?.wind !== wind) {
		state.pending = { ...emptyAir(world, state, next.windSpeed, next.windFrom), done: new Set() };
	}
	let share = Math.min(1, (AIR_TURN_MINUTES - into + HOUR) / AIR_TURN_MINUTES);
	spreadPending(state, state.pending, Math.ceil(state.stamps.size * share));
}

/** The key two winds share exactly when they spread air alike. */
function windKey(windSpeed: number, windFrom: number): string {
	return `${windSpeed}:${windFrom}`;
}

/** Spreads sources onto the pending air, in stamp order, until `goal` of them are on it. */
function spreadPending(state: State, pending: PendingAir, goal: number) {
	if (pending.done.size >= goal) return;
	for (let [key, placed] of state.stamps) {
		if (pending.done.has(key)) continue;
		applyAir(pending, placed.stamp, 1);
		pending.done.add(key);
		if (pending.done.size >= goal) return;
	}
}

/** The cell a tile lies in. */
export function cellOf(point: Point): Point {
	return { x: Math.floor(point.x / AIR_CELL_TILES), y: Math.floor(point.y / AIR_CELL_TILES) };
}

/** The noise level in dB(A) at a cell, every source together; silence reads −Infinity. */
export function noiseAt(pollution: Pollution, cell: Point): number {
	let energy = 0;
	for (let kind of SOURCE_KINDS) energy += pollution.sources[kind].noise.get(cell.x, cell.y);
	return decibels(energy);
}

/** The air and noise in a cell, every source together over the regional background. */
export function exposureInCell(pollution: Pollution, cell: Point): Exposure {
	let pm25 = PM25_BACKGROUND - pollution.trees.get(cell.x, cell.y);
	let nox = NOX_BACKGROUND;
	for (let kind of SOURCE_KINDS) {
		pm25 += pollution.sources[kind].pm25.get(cell.x, cell.y);
		nox += pollution.sources[kind].nox.get(cell.x, cell.y);
	}
	return { pm25: Math.max(0, pm25), nox, noise: Math.max(0, noiseAt(pollution, cell)) };
}

/** What a building's occupants breathe and hear, at its footprint's centre. */
export interface Exposure {
	/** µg/m³ of PM2.5. */
	pm25: number;
	/** µg/m³ of NOx. */
	nox: number;
	/** dB(A). */
	noise: number;
}

/**
 * The air and noise on a tile, read from its 40 m cell, after catching the fields up. A pass over
 * many tiles reads `pollutionOf(world)` once and `exposureInCell` per cell instead. A tile off
 * the map reads the regional background and silence.
 */
export function exposureAt(world: World, tile: Point): Exposure {
	return exposureInCell(pollutionOf(world), cellOf(tile));
}

/**
 * What each kind of source adds on a tile: µg/m³ above the background and its own noise level
 * in dB(A), 0 for silence. The levels do not add up to the total; their energies do.
 */
export function exposureBySource(world: World, tile: Point): Record<SourceKind, Exposure> {
	let pollution = pollutionOf(world);
	let cell = cellOf(tile);
	let share = (kind: SourceKind): Exposure => {
		let fields = pollution.sources[kind];
		return {
			pm25: fields.pm25.get(cell.x, cell.y),
			nox: fields.nox.get(cell.x, cell.y),
			noise: Math.max(0, decibels(fields.noise.get(cell.x, cell.y))),
		};
	};
	return { traffic: share("traffic"), industry: share("industry"), other: share("other") };
}

/** The exposure at a building's footprint centre. */
export function exposureOf(world: World, building: Building): Exposure {
	return exposureInCell(pollutionOf(world), footprintCell(building));
}

/** The cell under a building's footprint centre. */
function footprintCell(building: Building): Point {
	return cellOf({
		x: building.x + Math.floor(building.width / 2),
		y: building.y + Math.floor(building.height / 2),
	});
}

/**
 * Residents' mean exposure, each home weighted by who lives there; null in a city with no one
 * living in it. Noise is averaged as levels, the way exposure–response curves read it.
 */
export function populationExposure(world: World): Exposure | null {
	let pollution = pollutionOf(world);
	let residents = 0;
	let sum = { pm25: 0, nox: 0, noise: 0 };
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		let exposure = exposureInCell(pollution, footprintCell(building));
		residents += building.residents;
		sum.pm25 += exposure.pm25 * building.residents;
		sum.nox += exposure.nox * building.residents;
		sum.noise += exposure.noise * building.residents;
	}
	if (residents === 0) return null;
	return { pm25: sum.pm25 / residents, nox: sum.nox / residents, noise: sum.noise / residents };
}

/** Empty fields for the air's wind, with the trees' deposition already taken out. */
function freshState(world: World, greenery: string, windSpeed: number, windFrom: number): State {
	let { width, height } = world.data.config;
	let cells = {
		width: Math.ceil(width / AIR_CELL_TILES),
		height: Math.ceil(height / AIR_CELL_TILES),
	};
	let state: State = {
		pollution: {
			sources: {
				traffic: sourceFields(cells),
				industry: sourceFields(cells),
				other: sourceFields(cells),
			},
			trees: new Field(cells.width, cells.height),
		},
		wind: "",
		kernel: [],
		windSpeed: 0,
		greenery,
		trees: treesByCell(world),
		stamps: new Map(),
		generation: 0,
		pending: null,
	};
	install(state, emptyAir(world, state, windSpeed, windFrom));
	return state;
}

/**
 * Turns the air fields to a new wind at once: the plume and the trees' deposition for it, and
 * every source's stamp spread again. Noise ignores the wind and stays.
 */
function blowAgain(world: World, state: State, windSpeed: number, windFrom: number) {
	let air = emptyAir(world, state, windSpeed, windFrom);
	for (let placed of state.stamps.values()) applyAir(air, placed.stamp, 1);
	install(state, air);
}

/** Makes `air` the fields readers see, in the same source objects they already hold. */
function install(state: State, air: Air) {
	for (let kind of SOURCE_KINDS) {
		state.pollution.sources[kind].pm25 = air.fields[kind].pm25;
		state.pollution.sources[kind].nox = air.fields[kind].nox;
	}
	state.pollution.trees = air.trees;
	state.wind = air.wind;
	state.kernel = air.kernel;
	state.windSpeed = air.windSpeed;
}

/** Empty air fields for a wind, with the plume and the trees' deposition for it. */
function emptyAir(world: World, state: State, windSpeed: number, windFrom: number): Air {
	let { tileSizeMeters } = world.data.config;
	let { width, height } = state.pollution.trees;
	let fields = (): { pm25: Field; nox: Field } => ({
		pm25: new Field(width, height),
		nox: new Field(width, height),
	});
	let kernel = airKernel(tileSizeMeters * AIR_CELL_TILES, windVector(windSpeed, windFrom));
	return {
		wind: windKey(windSpeed, windFrom),
		kernel,
		windSpeed,
		fields: { traffic: fields(), industry: fields(), other: fields() },
		trees: deposition(world, state, kernel, windSpeed),
	};
}

/** What the trees counted in `state` take out of the air each day, for one wind's plume. */
function deposition(world: World, state: State, kernel: KernelWeight[], windSpeed: number): Field {
	let { tileSizeMeters } = world.data.config;
	let { width, height } = state.pollution.trees;
	let trees = new Field(width, height);
	let canopy = tileSizeMeters ** 2;
	let ownCell = kernel.filter((entry) => entry.dx === 0 && entry.dy === 0);
	let taps: FieldTap[] = [];
	for (let [index, count] of state.trees) {
		let removed =
			(count * canopy * TREE_DEPOSITION_GRAMS_PER_YEAR) / GRAMS_PER_KILOGRAM / DAYS_PER_YEAR;
		let [tap] = airTaps(index % width, Math.floor(index / width), removed, ownCell, windSpeed);
		if (tap !== undefined) taps.push(tap);
	}
	trees.stamp(taps);
	return trees;
}

/**
 * Recounts the trees after vegetation or parks changed and redraws only what they take out of
 * the air, for the map shown and the one being spread; every source's stamp holds as it was.
 */
function regreen(world: World, state: State, greenery: string) {
	state.greenery = greenery;
	state.trees = treesByCell(world);
	state.pollution.trees = deposition(world, state, state.kernel, state.windSpeed);
	let pending = state.pending;
	if (pending !== null) pending.trees = deposition(world, state, pending.kernel, pending.windSpeed);
}

/** The ids of every park, in id order, whose canopy cleans the air. */
function parksOf(world: World): string[] {
	return world
		.buildings()
		.filter((building) => world.content.buildings[building.type]?.category === "park")
		.map((building) => building.id)
		.sort();
}

/** Empty fields for one kind of source, above the background. */
function sourceFields(cells: { width: number; height: number }): SourceFields {
	return {
		pm25: new Field(cells.width, cells.height),
		nox: new Field(cells.width, cells.height),
		noise: new Field(cells.width, cells.height, 0, 1),
	};
}

/** Tree tiles in each cell, parks counted as canopy, by the cell's index in row order. */
function treesByCell(world: World): Map<number, number> {
	let layer = world.layers.vegetation;
	let columns = Math.ceil(world.data.config.width / AIR_CELL_TILES);
	let trees = new Map<number, number>();
	let count = (point: Point) => {
		let cell = cellOf(point);
		let index = cell.y * columns + cell.x;
		trees.set(index, (trees.get(index) ?? 0) + 1);
	};
	if (layer.fill === VEGETATION.trees) {
		for (let y = 0; y < world.data.config.height; y++) {
			for (let x = 0; x < world.data.config.width; x++) {
				if (layer.get({ x, y }) === VEGETATION.trees) count({ x, y });
			}
		}
		return trees;
	}
	for (let { point, value } of layer.nonFill()) {
		if (value === VEGETATION.trees) count(point);
	}
	for (let building of world.buildings()) {
		if (world.content.buildings[building.type]?.category !== "park") continue;
		for (let y = building.y; y < building.y + building.height; y++) {
			for (let x = building.x; x < building.x + building.width; x++) count({ x, y });
		}
	}
	return trees;
}

/** The wind as the direction it blows toward, scaled by speed, with north up the map. */
function windVector(speed: number, from: number): Wind {
	let radians = (from * Math.PI) / 180;
	return { x: -Math.sin(radians) * speed, y: Math.cos(radians) * speed };
}

/** A building's stamp: everything released in the cell under its centre. */
function pointStamp(key: string, source: SourceKind, cell: Point, emission: Emission): Stamp {
	return {
		key,
		source,
		air: {
			cells: [{ cellX: cell.x, cellY: cell.y, share: 1 }],
			pm25: emission.pm25,
			nox: emission.nox,
		},
		noise: { kind: "point", cellX: cell.x, cellY: cell.y, sound: emission.sound },
	};
}

/** A road's stamp: its air released along its pieces, and its noise heard along their length. */
function lineStamp(
	key: string,
	via: ReadonlyArray<Point>,
	tile: number,
	emission: Emission,
): Stamp {
	let pieces = piecesOf(via, tile);
	return {
		key,
		source: "traffic",
		air: { cells: releaseCells(pieces, tile), pm25: emission.pm25, nox: emission.nox },
		noise: { kind: "line", pieces, perMetre: emission.sound },
	};
}

/** Whether a source emits the same amounts from the same place as when it was last stamped. */
function placedAs(
	placed: Placed,
	emission: Emission,
	source: SourceKind,
	cellX: number,
	cellY: number,
	via: ReadonlyArray<Point> | null,
): boolean {
	return (
		placed.emission.pm25 === emission.pm25 &&
		placed.emission.nox === emission.nox &&
		placed.emission.sound === emission.sound &&
		placed.source === source &&
		placed.cellX === cellX &&
		placed.cellY === cellY &&
		placed.via === via
	);
}

/**
 * Records a source's new stamp, swapping it onto the fields for the one it replaces unless both
 * put the same amounts in the same cells.
 */
function place(world: World, state: State, previous: Placed | undefined, next: Placed) {
	state.stamps.set(next.stamp.key, next);
	if (previous !== undefined && sameStamp(previous.stamp, next.stamp)) return;
	if (previous !== undefined) applyStamp(world, state, previous.stamp, -1);
	applyStamp(world, state, next.stamp, 1);
	let pending = state.pending;
	if (pending === null || !pending.done.has(next.stamp.key)) return;
	if (previous !== undefined) applyAir(pending, previous.stamp, -1);
	applyAir(pending, next.stamp, 1);
}

/**
 * A road's tiles as straight pieces of at most `ROAD_PIECE_TILES`, in metres from tile centre to
 * tile centre, so a long road is heard along its whole length.
 */
function piecesOf(
	via: ReadonlyArray<Point>,
	tile: number,
): Array<{ from: MetrePoint; to: MetrePoint }> {
	let centre = (point: Point): MetrePoint => ({
		x: (point.x + 0.5) * tile,
		y: (point.y + 0.5) * tile,
	});
	let pieces: Array<{ from: MetrePoint; to: MetrePoint }> = [];
	let start = 0;
	for (let index = 1; index < via.length; index++) {
		let next = via[index + 1];
		let here = via[index]!;
		let before = via[index - 1]!;
		let turns =
			next === undefined ||
			next.x - here.x !== here.x - before.x ||
			next.y - here.y !== here.y - before.y;
		if (turns || index - start >= ROAD_PIECE_TILES) {
			pieces.push({ from: centre(via[start]!), to: centre(here) });
			start = index;
		}
	}
	if (pieces.length === 0 && via[0] !== undefined) {
		let only = centre(via[0]);
		pieces.push({
			from: { x: only.x - tile / 2, y: only.y },
			to: { x: only.x + tile / 2, y: only.y },
		});
	}
	return pieces;
}

/**
 * The cells a road releases its air pollution from: each piece's middle, with the piece's share
 * of the road's length, so a long road fouls the air along its whole course.
 */
function releaseCells(
	pieces: ReadonlyArray<{ from: MetrePoint; to: MetrePoint }>,
	tile: number,
): Array<{ cellX: number; cellY: number; share: number }> {
	let lengths = pieces.map(({ from, to }) => Math.max(1, Math.hypot(to.x - from.x, to.y - from.y)));
	let total = lengths.reduce((sum, length) => sum + length, 0);
	return pieces.map(({ from, to }, index) => {
		let cell = cellOf({ x: (from.x + to.x) / 2 / tile, y: (from.y + to.y) / 2 / tile });
		return { cellX: cell.x, cellY: cell.y, share: (lengths[index] ?? 0) / total };
	});
}

/** Whether two stamps of one source put the same amounts in the same cells. */
function sameStamp(a: Stamp, b: Stamp): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

/** Puts a source's taps onto the fields with `sign` 1, or takes them off with −1. */
function applyStamp(world: World, state: State, stamp: Stamp, sign: 1 | -1) {
	applyAir(airOf(state), stamp, sign);
	applyNoise(world, state, stamp, sign);
}

/** The air readers see now, as fields to stamp onto. */
function airOf(state: State): Air {
	let { sources, trees } = state.pollution;
	return {
		wind: state.wind,
		kernel: state.kernel,
		windSpeed: state.windSpeed,
		fields: {
			traffic: { pm25: sources.traffic.pm25, nox: sources.traffic.nox },
			industry: { pm25: sources.industry.pm25, nox: sources.industry.nox },
			other: { pm25: sources.other.pm25, nox: sources.other.nox },
		},
		trees,
	};
}

/** Spreads a source's air pollution down an air's wind, or takes it off with −1. */
function applyAir(air: Air, stamp: Stamp, sign: 1 | -1) {
	let { pm25, nox } = air.fields[stamp.source];
	let { kernel, windSpeed } = air;
	for (let { cellX, cellY, share } of stamp.air.cells) {
		if (stamp.air.pm25 > 0) {
			pm25.stamp(airTaps(cellX, cellY, stamp.air.pm25 * share, kernel, windSpeed), sign);
		}
		if (stamp.air.nox > 0) {
			nox.stamp(airTaps(cellX, cellY, stamp.air.nox * share, kernel, windSpeed), sign);
		}
	}
}

/** Spreads a source's noise around it, whatever the wind, or takes it off with −1. */
function applyNoise(world: World, state: State, stamp: Stamp, sign: 1 | -1) {
	let cellMetres = world.data.config.tileSizeMeters * AIR_CELL_TILES;
	let { noise } = state.pollution.sources[stamp.source];
	let source = stamp.noise;
	if (source.kind === "point") {
		if (source.sound > 0) {
			noise.stamp(
				noisePointTaps(source.cellX, source.cellY, decibels(source.sound), cellMetres),
				sign,
			);
		}
		return;
	}
	if (source.perMetre <= 0) return;
	let perMetre = decibels(source.perMetre);
	for (let piece of source.pieces) {
		noise.stamp(noiseLineTaps(piece.from, piece.to, perMetre, cellMetres), sign);
	}
}

/** The length of a segment's road, tile centre to tile centre. */
function segmentMetres(world: World, segment: RoadSegment): number {
	return Math.max(1, segment.via.length) * world.data.config.tileSizeMeters;
}
