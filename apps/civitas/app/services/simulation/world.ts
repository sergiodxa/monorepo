/**
 * The live world the engine mutates: the saved `WorldState` plus what is cheaper to keep as
 * objects (tile layers, random streams, the tile-to-building index, the road graph). Every
 * mutation goes through a method here, which records the change consumers will be sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom, restoreRandom } from "@sdxc/random";

import type { ContentSet } from "~/app/services/content/load";

import { coreContent } from "~/app/services/content/core";
import { deepFreeze } from "~/app/services/content/load";

import type { DensityTier, Zone } from "./catalog";
import type { DiagnosticsChange } from "./changes";
import type { Diagnostics } from "./diagnostics";
import type { Point, Rect } from "./geometry";
import type { LayerData } from "./layer";
import type { Roads, RoadSegment } from "./road-graph";
import type { Scenario } from "./scenario";
import type { MapSize } from "./settings";
import type { SoilGround } from "./soil";
import type {
	Ledger,
	Account,
	CityLimits,
	Building,
	LayerName,
	SavedLayerName,
	ScheduledEvent,
	PopulationFlow,
	SavedWorldState,
	Stats,
	TaxKind,
	TaxRates,
	UtilityMeter,
	WorldConfig,
	WorldState,
	WorldStateV1,
	WorldStateV2,
	WorldStateV3,
	WorldStateV4,
	WorldStateV5,
	WorldStateV6,
	WorldStateV7,
	WorldStateV8,
	WorldStateV9,
	WorldStateV10,
	WorldStateV11,
	WorldStateV12,
	WorldStateV13,
	WorldStateV14,
	WorldStateV15,
	WorldStateV16,
	WorldStateV17,
	WorldStateV18,
	WorldStateV19,
	WorldStateV20,
	WorldStateV21,
	WorldStateV22,
	WorldStateV23,
	WorldStateV24,
	WorldStateV25,
	WorldStateV26,
	WorldStateV27,
	WorldStateV28,
	WorldStateV29,
	WorldStateV30,
	WorldStateV31,
	WorldStateV32,
	WorldStateV33,
	WorldStateV34,
	WorldStateV35,
	WorldStateV36,
	WorldStateV37,
	WorldStateV38,
	WorldStateV39,
	WorldStateV40,
	WorldStateV41,
	WorldStateV42,
	WorldStateV43,
	WorldStateV44,
	WorldStateV45,
	WorldStateV46,
	WorldStateV47,
	WorldStateV48,
	WorldStateV49,
	WorldStateV50,
	WorldStateV51,
	WorldStateV52,
	WorldStateV53,
	WorldStateV54,
	WorldStateV55,
	WorldStateV56,
	WorldStateV57,
	WorldStateV58,
	WorldStateV59,
	WorldStateV60,
	WorldStateV61,
	WorldStateV62,
	WorldStateV63,
	WorldStateV64,
	WorldStateV65,
	WorldStateV66,
	WorldStateV67,
	WorldStateV68,
	WorldStateV69,
	WorldStateV70,
	WorldStateV71,
	WorldStateV72,
	WorldStateV73,
	WorldStateV74,
	WorldStateV75,
} from "./types";
import type {
	Utilities,
	UtilityGraph,
	UtilityLines,
	UtilityNetwork,
	UtilityNode,
	UtilitySegment,
} from "./utility-networks";

import { DAY, MONTH, YEAR } from "./calendar";
import { capitalFundFor } from "./capital-fund";
import { noClaims } from "./care-billing";
import { DENSITIES, defaultDensity, ROAD, TERRAIN, ZONE } from "./catalog";
import { ChangeLog } from "./changes";
import { BUENOS_AIRES_CLIMATE, drawWeather, normalWeather } from "./climate";
import { AGE_BANDS, emptyCohorts } from "./demography";
import { emptyDiagnostics } from "./diagnostics";
import { foundChamber } from "./elections";
import { isSea, levelFor } from "./elevation";
import { neighbors, rectTiles, tileKey } from "./geometry";
import { generateGroundwaterMap } from "./groundwater";
import {
	aquifersFor,
	BUENOS_AIRES_AQUIFERS,
	BUENOS_AIRES_RIVER,
	riverMonth,
	wellAquifer,
} from "./hydrology";
import { TileLayer } from "./layer";
import { nextSession } from "./legislature";
import { layNeighbourBands, START_AREA_TILES, startArea, surroundingTerritory } from "./limits";
import { encodeYard, settleLots, yardIndexes } from "./lots";
import { toCentavos } from "./money";
import { NEIGHBOURHOOD_BLOCK_TILES } from "./neighbourhoods";
import { enactAtFounding } from "./policies";
import { emptyQualified, seedQualified } from "./qualifications";
import { foundAggregate, foundingReserves } from "./region";
import { BUENOS_AIRES_DEPOSITS, depositsFor } from "./resources";
import { emptyRoads, NetworkGraph, paintRoads, RoadGraph, traceRoads } from "./road-graph";
import { ARGENTINA } from "./scenario";
import { noExams } from "./school-roll";
import { DEFAULT_SETTINGS, MAP_SIZES, PRESETS } from "./settings";
import { generateSoil } from "./soil";
import { numberStreets } from "./streets";
import { isPropertyBand, PROPERTY_BANDS } from "./taxes";
import { coastalStripTiles, generateTerrain } from "./terrain";
import {
	designCode,
	emptyUtilities,
	NETWORKS,
	networkKind,
	networkOn,
	paintUtility,
	traceUtility,
	utilitiesUnderRoads,
	UTILITY_NETWORKS,
} from "./utility-networks";
import { beginWaste } from "./waste";

/**
 * Whether writing `value` to `layer` takes the tile out of any yard: a road, water or a change of
 * zone, since a lot holds only its zone's open land.
 */
function takesYard(layer: LayerName, value: number): boolean {
	if (layer === "transport") return value !== ROAD.none;
	if (layer === "terrain") return value === TERRAIN.water;
	return layer === "zoning";
}

/** Every layer a save holds, in the order they are generated and saved. */
/** The layers whose writes change the ground itself. */
const GROUND_LAYERS: ReadonlySet<LayerName> = new Set<LayerName>(["terrain", "elevation", "soil"]);

export const LAYER_NAMES: ReadonlyArray<SavedLayerName> = [
	"terrain",
	"elevation",
	"vegetation",
	"zoning",
	"soil",
	"density",
];

/** The share of a small map's width the regional highway runs in from the west. */
const HIGHWAY_SHARE = 0.25;

/** Widest map whose highway stops at `HIGHWAY_SHARE`, as the small town's map always has. */
const SMALL_MAP_TILES = 2 * START_AREA_TILES;

/**
 * Tiles the regional highway runs in from the west edge, where the first town begins: a quarter
 * of a small map, and on a larger one up to the plateau half a block short of the bluff, so the
 * city starts within reach of the estuary, as Buenos Aires stands on its barranca.
 */
function highwayLength(terrain: TileLayer, row: number): number {
	let { width } = terrain;
	let quarter = Math.floor(width * HIGHWAY_SHARE);
	if (width <= SMALL_MAP_TILES) return quarter;
	let shore = width;
	while (shore > 0 && terrain.get({ x: shore - 1, y: row }) === TERRAIN.water) shore -= 1;
	let bluff = shore - coastalStripTiles(width);
	return Math.max(quarter, bluff - NEIGHBOURHOOD_BLOCK_TILES / 2);
}

/** A 128 by 96 tile map of 10 m tiles, hour-long ticks, and modest regional links. */
export const DEFAULT_CONFIG: WorldConfig = {
	seed: "civitas",
	width: 128,
	height: 96,
	tileSizeMeters: 10,
	elevationStep: 2,
	roadMaxClimb: 2,
	reclaimedWaterDepth: 4,
	minutesPerTick: 60,
	historyMonths: 240,
	settings: DEFAULT_SETTINGS,
	climate: BUENOS_AIRES_CLIMATE,
	startingFunds: 400_000,
	startingInvestment: 600_000,
	worksPayLand: true,
	groundwater: true,
	upstreamTowns: true,
	migration: {
		referenceIncome: 900,
		elasticity: 2,
		arrivalShare: 0.35,
		departureShare: 0.15,
		movingCost: 3_000,
		paybackMonths: 24,
	},
	connections: {
		electricityImport: 600,
		waterImport: 200,
		internetImport: 2_000,
		gasImport: 400,
		regionalJobs: 120,
		regionalLabor: 40,
		industrialMarket: 400,
	},
	prices: {
		electricityImport: 0.14,
		waterImport: 1.1,
		electricityTariff: 0.18,
		waterTariff: 1.4,
		wage: 1_500,
		rentPerSquareMeter: 9,
		migrantSavings: 900,
		schoolShortfall: 250,
		healthcareShortfall: 40,
		recreationValue: 15,
		earthworks: 12,
		reclamation: 30,
		road: 220,
	},
};

/** Account ids of the playable city's economic actors and the rest of the world. */
const CITY_ACCOUNTS = {
	households: "a-households",
	businesses: "a-businesses",
	external: "a-external",
} as const;

/** A world's indicators before any system has run. */
export function emptyStats(): Stats {
	let utility = { supply: 0, demand: 0, produced: 0, imported: 0, satisfaction: 1 };
	return {
		population: 0,
		housingCapacity: 0,
		laborForce: 0,
		jobs: 0,
		employed: 0,
		commuters: 0,
		inboundCommuters: 0,
		unemployed: 0,
		electricity: { ...utility },
		water: { ...utility },
		demand: { residential: 0, commercial: 0, industrial: 0 },
		education: {
			capacity: 0,
			students: 0,
			enrolled: 0,
			unmet: { unreached: 0, full: 0 },
			funding: { enrolled: 0, funded: 0, scholarships: 0 },
			exams: noExams(),
		},
		healthcare: {
			capacity: 0,
			demand: 0,
			treated: 0,
			unmet: { unreached: 0, full: 0 },
			claims: noClaims(),
		},
	};
}

/** A save in the current shape, migrated forward one version at a time. */
export function migrateState(state: SavedWorldState): WorldState {
	if (state.version === 1) return migrateState(migrateV1(state));
	if (state.version === 2) return migrateState(migrateV2(state));
	if (state.version === 3) return migrateState(migrateV3(state));
	if (state.version === 4) return migrateState(migrateV4(state));
	if (state.version === 5) return migrateState(migrateV5(state));
	if (state.version === 6) return migrateState(migrateV6(state));
	if (state.version === 7) return migrateState(migrateV7(state));
	if (state.version === 8) return migrateState(migrateV8(state));
	if (state.version === 9) return migrateState(migrateV9(state));
	if (state.version === 10) return migrateState(migrateV10(state));
	if (state.version === 11) return migrateState(migrateV11(state));
	if (state.version === 12) return migrateState(migrateV12(state));
	if (state.version === 13) return migrateState(migrateV13(state));
	if (state.version === 14) return migrateState(migrateV14(state));
	if (state.version === 15) return migrateState(migrateV15(state));
	if (state.version === 16) return migrateState(migrateV16(state));
	if (state.version === 17) return migrateState(migrateV17(state));
	if (state.version === 18) return migrateState(migrateV18(state));
	if (state.version === 19) return migrateState(migrateV19(state));
	if (state.version === 20) return migrateState(migrateV20(state));
	if (state.version === 21) return migrateState(migrateV21(state));
	if (state.version === 22) return migrateState(migrateV22(state));
	if (state.version === 23) return migrateState(migrateV23(state));
	if (state.version === 24) return migrateState(migrateV24(state));
	if (state.version === 25) return migrateState(migrateV25(state));
	if (state.version === 26) return migrateState(migrateV26(state));
	if (state.version === 27) return migrateState(migrateV27(state));
	return migrateLater(state);
}

/** The versions `migrateState` moves forward itself; `migrateLater` takes every later one. */
type EarlyVersion =
	| 1
	| 2
	| 3
	| 4
	| 5
	| 6
	| 7
	| 8
	| 9
	| 10
	| 11
	| 12
	| 13
	| 14
	| 15
	| 16
	| 17
	| 18
	| 19
	| 20
	| 21
	| 22
	| 23
	| 24
	| 25
	| 26
	| 27;

/** A save of version 28 or later in the current shape, migrated forward one version at a time. */
function migrateLater(state: Exclude<SavedWorldState, { version: EarlyVersion }>): WorldState {
	if (state.version === 28) return migrateState(migrateV28(state));
	if (state.version === 29) return migrateState(migrateV29(state));
	if (state.version === 30) return migrateState(migrateV30(state));
	if (state.version === 31) return migrateState(migrateV31(state));
	if (state.version === 32) return migrateState(migrateV32(state));
	if (state.version === 33) return migrateState(migrateV33(state));
	if (state.version === 34) return migrateState(migrateV34(state));
	if (state.version === 35) return migrateState(migrateV35(state));
	if (state.version === 36) return migrateState(migrateV36(state));
	if (state.version === 37) return migrateState(migrateV37(state));
	if (state.version === 38) return migrateState(migrateV38(state));
	if (state.version === 39) return migrateState(migrateV39(state));
	if (state.version === 40) return migrateState(migrateV40(state));
	if (state.version === 41) return migrateState(migrateV41(state));
	if (state.version === 42) return migrateState(migrateV42(state));
	if (state.version === 43) return migrateState(migrateV43(state));
	if (state.version === 44) return migrateState(migrateV44(state));
	if (state.version === 45) return migrateState(migrateV45(state));
	if (state.version === 46) return migrateState(migrateV46(state));
	if (state.version === 47) return migrateState(migrateV47(state));
	if (state.version === 48) return migrateState(migrateV48(state));
	if (state.version === 49) return migrateState(migrateV49(state));
	if (state.version === 50) return migrateState(migrateV50(state));
	if (state.version === 51) return migrateState(migrateV51(state));
	if (state.version === 52) return migrateState(migrateV52(state));
	if (state.version === 53) return migrateState(migrateV53(state));
	if (state.version === 54) return migrateState(migrateV54(state));
	if (state.version === 55) return migrateState(migrateV55(state));
	if (state.version === 56) return migrateState(migrateV56(state));
	if (state.version === 57) return migrateState(migrateV57(state));
	if (state.version === 58) return migrateState(migrateV58(state));
	if (state.version === 59) return migrateState(migrateV59(state));
	if (state.version === 60) return migrateState(migrateV60(state));
	if (state.version === 61) return migrateState(migrateV61(state));
	if (state.version === 62) return migrateState(migrateV62(state));
	if (state.version === 63) return migrateState(migrateV63(state));
	if (state.version === 64) return migrateState(migrateV64(state));
	if (state.version === 65) return migrateState(migrateV65(state));
	if (state.version === 66) return migrateState(migrateV66(state));
	if (state.version === 67) return migrateState(migrateV67(state));
	if (state.version === 68) return migrateState(migrateV68(state));
	if (state.version === 69) return migrateState(migrateV69(state));
	if (state.version === 70) return migrateState(migrateV70(state));
	if (state.version === 71) return migrateState(migrateV71(state));
	if (state.version === 72) return migrateState(migrateV72(state));
	if (state.version === 73) return migrateState(migrateV73(state));
	if (state.version === 74) return migrateState(migrateV74(state));
	if (state.version === 75) return migrateV75(state);
	return state;
}

/**
 * Version 23 had no soil: the save's own map gets the soil a new world of the same seed and
 * ground would, on the same `soil` stream, so graded ground keeps its natural class.
 */
function migrateV23(state: WorldStateV23): WorldStateV24 {
	let { soil, random } = soilFor(state);
	return { ...state, version: 24, layers: { ...state.layers, soil }, random };
}

/** The soil a new world of the state's seed and ground would have, and the stream it drew. */
function soilFor(state: Pick<WorldStateV23, "config" | "layers" | "random">): {
	soil: LayerData;
	random: WorldState["random"];
} {
	let { width, height, seed, elevationStep } = state.config;
	let terrain = TileLayer.fromJSON(state.layers.terrain);
	let elevation = TileLayer.fromJSON(state.layers.elevation);
	let soil = new TileLayer(width, height);
	let stream = createRandom(`${seed}:soil`);
	generateSoil(groundOf(terrain, elevation, elevationStep), stream, (point, code) =>
		soil.set(point, code),
	);
	return { soil: soil.toJSON(), random: { ...state.random, soil: stream.state() } };
}

/**
 * How each field of the current shape is restored when a save lacks it: the value the migration
 * that added it would give, `optional` for a field a world may lack, or `required` for one no
 * save can be repaired without. A save written while its own code was mid-change can lack them.
 */
const FIELD_REPAIRS: {
	[Field in keyof Required<WorldState>]:
		| "required"
		| "optional"
		| ((state: WorldState) => WorldState[Field]);
} = {
	version: "required",
	config: "required",
	content: () => structuredClone(coreContent()),
	time: "required",
	nextId: "required",
	nextEventSeq: "required",
	random: "required",
	layers: "required",
	roads: "required",
	territories: "required",
	governance: () => ({ streaks: {}, decisions: [], fiscal: {} }),
	aggregates: () => ({}),
	agreements: () => ({}),
	opinion: () => ({ expectations: {}, governments: {} }),
	chambers: () => ({}),
	bills: () => ({}),
	governments: "required",
	player: "required",
	city: "required",
	accounts: "required",
	buildings: "required",
	parcels: "optional",
	travel: "optional",
	waste: "optional",
	litter: "optional",
	sanitationGrace: "optional",
	riverDredging: "optional",
	canals: "optional",
	walls: "optional",
	riverBasin: "optional",
	riverQuality: "optional",
	sanitationOverflow: "optional",
	traffic: "optional",
	developerCredit: "optional",
	connections: "required",
	population: "required",
	events: "required",
	ledger: "required",
	populationFlows: "required",
	meter: "required",
	stats: "required",
	history: "required",
	debt: "required",
	providers: () => ({}),
	advances: () => [],
	schools: () => [],
	revenueSharing: "required",
	weather: "required",
	aquifers: (state) => groundwaterFor(state.config, state.time).aquifers,
	river: (state) => groundwaterFor(state.config, state.time).river,
	deposits: (state) => depositsFor(BUENOS_AIRES_DEPOSITS, state.config.width, state.config.height),
	utilities: (state) => linesUnderRoads(state, "r"),
	floods: () => [],
	neighbourhoods: () => [],
	exportMarket: (state) => ({ jobs: state.config.connections.industrialMarket }),
	serviceRepute: "optional",
	wageLevel: "optional",
	limits: "optional",
	higherRoll: "optional",
	studyingAway: "optional",
	privateRoll: "optional",
	privateCampuses: "optional",
	fuel: "optional",
	transit: "optional",
};

/**
 * Fills each field the state's version promises but the state lacks, as `FIELD_REPAIRS` says,
 * and the soil layer from the seed. A field marked `required` stays missing, for `missingFields`.
 */
export function repairState(state: WorldState): WorldState {
	let repaired: Record<string, unknown> = { ...state };
	for (let [field, repair] of Object.entries(FIELD_REPAIRS)) {
		if (repaired[field] != null || typeof repair !== "function") continue;
		repaired[field] = repair(repaired as unknown as WorldState);
	}
	let fixed = repaired as unknown as WorldState;
	let { layers } = fixed;
	if (layers?.soil == null && layers?.terrain != null && layers.elevation != null) {
		let { soil, random } = soilFor(fixed);
		fixed = { ...fixed, layers: { ...fixed.layers, soil }, random };
	}
	if (fixed.content != null && fixed.content.densities == null) {
		fixed = { ...fixed, content: { ...fixed.content, densities: structuredClone([...DENSITIES]) } };
	}
	if (fixed.layers?.density == null && fixed.layers?.zoning != null) {
		let density = densityFor(fixed.layers.zoning, fixed.content?.densities ?? DENSITIES);
		fixed = { ...fixed, layers: { ...fixed.layers, density } };
	}
	return withEveryNetwork(withEveryStat(fixed));
}

/**
 * Gives a save every stat a new game starts with: a figure the save lacks, at the top or one
 * level down, takes its starting value, so systems reading last month's figures always find them.
 */
function withEveryStat(state: WorldState): WorldState {
	if (state.stats == null) return state;
	let stats: Record<string, unknown> = { ...state.stats };
	for (let [key, start] of Object.entries(emptyStats())) {
		let saved = stats[key];
		if (saved == null) {
			stats[key] = start;
			continue;
		}
		if (!isRecord(start) || !isRecord(saved)) continue;
		let filled: Record<string, unknown> = { ...saved };
		for (let [inner, value] of Object.entries(start)) filled[inner] ??= value;
		stats[key] = filled;
	}
	return { ...state, stats: stats as unknown as Stats };
}

/** Whether `value` is a plain object of named fields. */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Gives a save every network the catalog now lists: one it predates is laid under its roads when
 * streets carry it and the game has it on, and starts empty otherwise.
 */
function withEveryNetwork(state: WorldState): WorldState {
	if (state.utilities == null || state.roads == null || state.layers?.terrain == null) return state;
	let missing = NETWORKS.filter((kind) => state.utilities[kind.id] == null);
	if (missing.length === 0) return state;
	let laid = linesUnderRoads(state, "n");
	let empty = emptyUtilities();
	let utilities = { ...state.utilities };
	for (let kind of missing) utilities[kind.id] = laid[kind.id] ?? empty[kind.id];
	return { ...state, utilities };
}

/** The fields and layers of the current shape a state lacks, by name; none for a whole world. */
export function missingFields(state: WorldState): string[] {
	let found: string[] = [];
	let fields = state as unknown as Record<string, unknown>;
	for (let [field, repair] of Object.entries(FIELD_REPAIRS)) {
		if (repair !== "optional" && fields[field] == null) found.push(field);
	}
	for (let name of LAYER_NAMES) {
		if (state.layers != null && state.layers[name] == null) found.push(`layers.${name}`);
	}
	return found;
}

/**
 * Version 27 carried power and water along every road; each road gets a line of each under
 * it, owned as the road is, so the next day serves exactly the buildings it served before.
 */
function migrateV27(state: WorldStateV27): WorldStateV28 {
	let nextId = state.nextId;
	let utilities = linesUnderRoads(state, "", () => nextId++);
	return { ...state, version: 28, utilities, nextId };
}

/**
 * Version 28 kept no flood history, so the record starts empty.
 */
function migrateV28(state: WorldStateV28): WorldStateV29 {
	return { ...state, version: 29, floods: [] };
}

/**
 * Version 30 had no densities: the content takes the core tiers, and every zoned tile its zone's
 * lowest tier, which allows every building its zone allowed before.
 */
function migrateV30(state: WorldStateV30): WorldStateV31 {
	let densities = structuredClone([...DENSITIES]);
	return {
		...state,
		version: 31,
		layers: { ...state.layers, density: densityFor(state.layers.zoning, densities) },
		content: { ...state.content, densities },
	};
}

/** A density layer with every zoned tile at its zone's lowest tier. */
function densityFor(zoningData: LayerData, densities: ReadonlyArray<DensityTier>): LayerData {
	let zoning = TileLayer.fromJSON(zoningData);
	let density = new TileLayer(zoning.width, zoning.height);
	for (let y = 0; y < zoning.height; y++) {
		for (let x = 0; x < zoning.width; x++) {
			let zone = zoning.get({ x, y }) as Zone;
			if (zone !== ZONE.none) density.set({ x, y }, Math.max(0, defaultDensity(densities, zone)));
		}
	}
	return density.toJSON();
}

/**
 * Power and water under every road of `state`, owned as each road is. Ids take `mark` before
 * their number, so lines a repair lays never collide with the ids the world's counter gives.
 */
function linesUnderRoads(
	state: Pick<WorldStateV28, "roads" | "config" | "layers" | "connections" | "nextId">,
	mark: string,
	next: () => number = (() => {
		let count = 1;
		return () => count++;
	})(),
): Utilities {
	return utilitiesUnderRoads({
		roads: state.roads,
		width: state.config.width,
		height: state.config.height,
		chunkSize: state.layers.terrain.chunkSize,
		anchors: state.connections.map((connection) => connection.tile),
		nextId: (prefix) => `${prefix}-${mark}${next()}`,
		settings: state.config.settings,
	});
}

/** What soil generation reads of a map's terrain and heights. */
function groundOf(terrain: TileLayer, elevation: TileLayer, step: number): SoilGround {
	return {
		width: terrain.width,
		height: terrain.height,
		elevation: (point) => elevation.get(point) * step,
		isWater: (point) => terrain.get(point) === TERRAIN.water,
		isSand: (point) => terrain.get(point) === TERRAIN.sand,
	};
}

/**
 * Version 20 had no groundwater: the aquifers start at their natural heads and the river at the
 * current month's normal flow, so the city's water stays the same until a dry month or a
 * drawn-down aquifer changes it.
 */
function migrateV20(state: WorldStateV20): WorldStateV21 {
	return { ...state, version: 21, ...groundwaterFor(state.config, state.time) };
}

/** Version 21 kept no school roll; schools seat their pupils on the next day they run. */
function migrateV21(state: WorldStateV21): WorldStateV22 {
	return { ...state, version: 22, schools: [] };
}

/** The aquifers at their natural heads and the river at the normal flow of the month under way. */
function groundwaterFor(config: WorldConfig, time: number): Pick<WorldState, "aquifers" | "river"> {
	let tileArea = config.tileSizeMeters ** 2;
	let month = Math.floor((time % YEAR) / MONTH);
	let rainfall = config.climate.months[month]?.rainfall ?? 0;
	return {
		aquifers: aquifersFor(BUENOS_AIRES_AQUIFERS, config.width, config.height, tileArea),
		river: riverMonth(BUENOS_AIRES_RIVER, rainfall, MONTH / DAY),
	};
}

/** Version 19 households owed no care advances, so none is outstanding. */
function migrateV19(state: WorldStateV19): WorldStateV20 {
	return { ...state, version: 20, advances: [] };
}

/** Version 18 governments followed no rules, so none has a run of months or a decision yet. */
function migrateV18(state: WorldStateV18): WorldStateV19 {
	return { ...state, version: 19, governance: { streaks: {}, decisions: [] } };
}

/** Version 22 simulated no city around the playable one, so it resumes with none. */
function migrateV22(state: WorldStateV22): WorldStateV23 {
	return { ...state, version: 23, aggregates: {} };
}

/** Version 24 governments had made no agreements, so none is proposed or in force. */
function migrateV24(state: WorldStateV24): WorldStateV25 {
	return { ...state, version: 25, agreements: {} };
}

/** Version 25 residents judged no government, so expectations start from the next month's outcomes. */
function migrateV25(state: WorldStateV25): WorldStateV26 {
	return { ...state, version: 26, opinion: { expectations: {}, governments: {} } };
}

/** Version 29 games applied every command at once, so they keep doing so and found no chamber. */
function migrateV29(state: WorldStateV29): WorldStateV30 {
	let settings = { ...state.config.settings, legislature: "decree" as const };
	return { ...state, version: 30, config: { ...state.config, settings }, chambers: {}, bills: {} };
}

/**
 * Version 31 bills gain the session that votes them, and a failed one the session it may be sent
 * to again; a chamber founded from Buenos Aires gets the scenario's emergency support.
 */
function migrateV31(state: WorldStateV31): WorldStateV32 {
	let bills = Object.fromEntries(
		Object.entries(state.bills).map(([id, bill]) => {
			let votesAt = bill.decidedAt ?? nextSession(bill.submittedAt);
			let failed = bill.status === "failed" || bill.status === "lapsed";
			return [
				id,
				failed ? { ...bill, votesAt, nextVoteAt: nextSession(state.time) } : { ...bill, votesAt },
			];
		}),
	);
	let founded = new Map((ARGENTINA.chambers ?? []).map((chamber) => [chamber.id, chamber]));
	let chambers = Object.fromEntries(
		Object.entries(state.chambers).map(([id, chamber]) => {
			let blocs = chamber.blocs.map((bloc) => {
				let support = founded.get(id)?.blocs.find((seed) => seed.id === bloc.id)?.emergencySupport;
				return support === undefined ? bloc : { ...bloc, emergencySupport: support };
			});
			return [id, { ...chamber, blocs }];
		}),
	);
	return { ...state, version: 32, bills, chambers };
}

/**
 * Version 32 chambers held no elections: one founded from Buenos Aires takes the scenario's
 * calendar from the save's own date, its first election the next one due.
 */
function migrateV32(state: WorldStateV32): WorldStateV33 {
	let seeds = new Map((ARGENTINA.chambers ?? []).map((seed) => [seed.id, seed]));
	let chambers = Object.fromEntries(
		Object.entries(state.chambers).map(([id, chamber]) => {
			let seed = seeds.get(id);
			if (seed === undefined) return [id, chamber];
			let { elections } = foundChamber(seed, state.config.settings.startYear, state.time);
			return [id, elections === undefined ? chamber : { ...chamber, elections }];
		}),
	);
	return { ...state, version: 33, chambers };
}

/**
 * Version 33 opposition blocs proposed nothing: the game keeps that rule, and a chamber founded
 * from Buenos Aires takes each bloc's leaning from the scenario for a game that switches it on.
 */
function migrateV33(state: WorldStateV33): WorldStateV34 {
	let seeds = new Map((ARGENTINA.chambers ?? []).map((seed) => [seed.id, seed]));
	let chambers = Object.fromEntries(
		Object.entries(state.chambers).map(([id, chamber]) => {
			let blocs = chamber.blocs.map((bloc) => {
				let proposes = seeds.get(id)?.blocs.find((seed) => seed.id === bloc.id)?.proposes;
				return proposes === undefined ? bloc : { ...bloc, proposes };
			});
			return [id, { ...chamber, blocs }];
		}),
	);
	let settings = { ...state.config.settings, opposition: "silent" as const };
	return { ...state, version: 34, config: { ...state.config, settings }, chambers };
}

/** Version 34 recorded no government's monthly accounts; the next month closed records them. */
function migrateV34(state: WorldStateV34): WorldStateV35 {
	return { ...state, version: 35, governance: { ...state.governance, fiscal: {} } };
}

/**
 * Version 35 recorded accounts that counted construction as running spending: they are dropped,
 * and the next month-close records them afresh, its deficit run starting from that month.
 */
function migrateV35(state: WorldStateV35): WorldStateV36 {
	return { ...state, version: 36, governance: { ...state.governance, fiscal: {} } };
}

/**
 * Version 36 kept the outside market and the region constant: the save plays on at a fixed pace,
 * with a market of the size its configuration names.
 */
function migrateV36(state: WorldStateV36): WorldStateV37 {
	let settings = { ...state.config.settings, growthPace: "fixed" as const };
	let exportMarket = { jobs: state.config.connections.industrialMarket };
	return { ...state, version: 37, config: { ...state.config, settings }, exportMarket };
}

/**
 * Version 37 named no neighbourhoods; the city names its own at the next month's start.
 */
function migrateV37(state: WorldStateV37): WorldStateV38 {
	return { ...state, version: 38, neighbourhoods: [] };
}

/**
 * Version 38 kept no rule for rent burden: households never moved for it and rents never rose
 * for scarcity, so the migrated game keeps housing pressure off, which its player may switch on.
 */
function migrateV38(state: WorldStateV38): WorldStateV39 {
	let settings = { ...state.config.settings, housingPressure: "off" as const };
	return { ...state, version: 39, config: { ...state.config, settings } };
}

/**
 * Version 39 gave care of one general kind from a clinic: the save's content takes the core
 * pack's health types, so its clinics stand on as health posts giving the same primary care and
 * the hospital modules become available to build.
 */
function migrateV39(state: WorldStateV39): WorldStateV40 {
	let core = coreContent().buildings;
	let buildings = { ...state.content.buildings };
	for (let [id, type] of Object.entries(core)) {
		if (type.category === "health") buildings[id] = structuredClone(type);
	}
	return { ...state, version: 40, content: { ...state.content, buildings } };
}

/**
 * Version 40 ran diesel generators on fuel nobody paid for, so the migrated game keeps it free and
 * its accounts unchanged, which its player may switch to bought.
 */
function migrateV40(state: WorldStateV40): WorldStateV41 {
	let settings = { ...state.config.settings, generationFuel: "free" as const };
	return { ...state, version: 41, config: { ...state.config, settings } };
}

/**
 * Version 41 wore roads by rules the maintenance budget barely moved: a save that wore keeps them
 * as `original`, which its player may switch to the current pace.
 */
function migrateV41(state: WorldStateV41): WorldStateV42 {
	let { wear } = state.config.settings;
	if (wear === "on") wear = "original";
	let settings = { ...state.config.settings, wear };
	return { ...state, version: 42, config: { ...state.config, settings } };
}

/**
 * Version 42 judged approval without the streets: the migrated game keeps judging it that way,
 * which its player may switch to judging them.
 */
function migrateV42(state: WorldStateV42): WorldStateV43 {
	let settings = { ...state.config.settings, streetsOpinion: "ignored" as const };
	return { ...state, version: 43, config: { ...state.config, settings } };
}

/**
 * Version 43 barely slowed a town without schools or care: the migrated game keeps that rule,
 * which its player may switch to felt.
 */
function migrateV43(state: WorldStateV43): WorldStateV44 {
	let settings = { ...state.config.settings, missingServices: "light" as const };
	return { ...state, version: 44, config: { ...state.config, settings } };
}

/**
 * Version 44 left care need untouched by dirty air and noise: the migrated game keeps it so,
 * which its player may switch to counted.
 */
function migrateV44(state: WorldStateV44): WorldStateV45 {
	let settings = { ...state.config.settings, exposureCare: "ignored" as const };
	return { ...state, version: 45, config: { ...state.config, settings } };
}

/**
 * Version 45 paid every job the same wage: the migrated game keeps paying it that way, so its
 * households' incomes do not jump, and its player may switch to paying by qualification.
 */
function migrateV45(state: WorldStateV45): WorldStateV46 {
	let settings = { ...state.config.settings, wages: "flat" as const };
	return { ...state, version: 46, config: { ...state.config, settings } };
}

/**
 * Version 46 held rents at their level however many homes stood empty: the migrated game keeps
 * that rule, which its player may switch to letting rents fall.
 */
function migrateV46(state: WorldStateV46): WorldStateV47 {
	let settings = { ...state.config.settings, vacancyRents: "hold" as const };
	return { ...state, version: 47, config: { ...state.config, settings } };
}

/**
 * Version 47 had no estuary water plants: the save's content takes the core pack's water types,
 * so the plants become available to build and its pumps and wells stand on as they were.
 */
function migrateV47(state: WorldStateV47): WorldStateV48 {
	let core = coreContent().buildings;
	let buildings = { ...state.content.buildings };
	for (let [id, type] of Object.entries(core)) {
		if (type.category === "water" && buildings[id] === undefined)
			buildings[id] = structuredClone(type);
	}
	return { ...state, version: 48, content: { ...state.content, buildings } };
}

/**
 * Version 48 had no city limits: the migrated game keeps its whole map open, so everything on it
 * stays the city's, and names the map size nearest its own.
 */
function migrateV48(state: WorldStateV48): WorldStateV49 {
	let settings = {
		...state.config.settings,
		cityLimits: "open" as const,
		landPurchase: "full" as const,
		mapSize: nearestMapSize(state.config.width, state.config.height),
	};
	return { ...state, version: 49, config: { ...state.config, settings } };
}

/**
 * Version 49 kept every secondary graduate at home: the migrated game keeps doing so, which its
 * player may switch to students leaving to study, and the nation pays for its universities.
 */
function migrateV49(state: WorldStateV49): WorldStateV50 {
	let settings = {
		...state.config.settings,
		studentMigration: "ignored" as const,
		universityFunding: "nation" as const,
	};
	return { ...state, version: 50, config: { ...state.config, settings } };
}

/** Version 50 bought fuel at the base oil price: the migrated game keeps it steady. */
function migrateV50(state: WorldStateV50): WorldStateV51 {
	let settings = { ...state.config.settings, oilMarket: "steady" as const };
	return { ...state, version: 51, config: { ...state.config, settings } };
}

/** Version 51 let cars and freight run on free fuel: the migrated game keeps it free. */
function migrateV51(state: WorldStateV51): WorldStateV52 {
	let settings = { ...state.config.settings, vehicleFuel: "free" as const };
	return { ...state, version: 52, config: { ...state.config, settings } };
}

/**
 * Keeps a save from before pensions without them: its retirees go on living without income,
 * as they did.
 */
function migrateV52(state: WorldStateV52): WorldStateV53 {
	let settings = { ...state.config.settings, pensions: "none" as const };
	return { ...state, version: 53, config: { ...state.config, settings } };
}

/**
 * Version 53 had children at the earlier, higher rates: the migrated game keeps them, so its
 * city does not change course, and its player may switch to today's.
 */
function migrateV53(state: WorldStateV53): WorldStateV54 {
	let settings = { ...state.config.settings, fertility: "high" as const };
	return { ...state, version: 54, config: { ...state.config, settings } };
}

/**
 * Version 54 had no river reservoirs: the save's content takes the core pack's water types it
 * lacks, so a reservoir becomes available to build and every other water type stands as it was.
 */
function migrateV54(state: WorldStateV54): WorldStateV55 {
	let core = coreContent().buildings;
	let buildings = { ...state.content.buildings };
	for (let [id, type] of Object.entries(core)) {
		if (type.category === "water" && buildings[id] === undefined)
			buildings[id] = structuredClone(type);
	}
	return { ...state, version: 55, content: { ...state.content, buildings } };
}

/**
 * Keeps a save from before regional shopping buying everything from the city's businesses,
 * whatever shops it has, as it did.
 */
function migrateV55(state: WorldStateV55): WorldStateV56 {
	let settings = { ...state.config.settings, shopping: "anywhere" as const };
	return { ...state, version: 56, config: { ...state.config, settings } };
}

/**
 * Version 56 had no water storage tanks: the save's content takes the core pack's water types it
 * lacks, so a tank becomes available to build and every other water type stands as it was.
 */
function migrateV56(state: WorldStateV56): WorldStateV57 {
	return { ...state, version: 57, content: withCoreWaterTypes(state.content) };
}

/** Version 57 had no aqueduct reception stations: the core ones join the save's content. */
function migrateV57(state: WorldStateV57): WorldStateV58 {
	return { ...state, version: 58, content: withCoreWaterTypes(state.content) };
}

/**
 * Keeps a save from before housing tenure charging every home its full rent, as it did.
 */
function migrateV58(state: WorldStateV58): WorldStateV59 {
	let settings = { ...state.config.settings, tenure: "everyone-rents" as const };
	return { ...state, version: 59, config: { ...state.config, settings } };
}

/**
 * Keeps a save from before business ownership paying four fifths of dividends to residents.
 */
function migrateV59(state: WorldStateV59): WorldStateV60 {
	let settings = { ...state.config.settings, ownership: "residents" as const };
	return { ...state, version: 60, config: { ...state.config, settings } };
}

/**
 * Moves a version-60 save forward: newcomers keep arriving in the Buenos Aires mix.
 */
function migrateV60(state: WorldStateV60): WorldStateV61 {
	let settings = { ...state.config.settings, arrivals: "city-mix" as const };
	return { ...state, version: 61, config: { ...state.config, settings } };
}

/**
 * Version 61 had no sanitation: it plays with sanitation off, so its streets lay no sewers, and
 * the core outfall and treatment works join its content for a player who turns it on.
 */
function migrateV61(state: WorldStateV61): WorldStateV62 {
	let settings = { ...state.config.settings, sanitation: "off" as const };
	let content = withCoreWaterTypes(state.content);
	return { ...state, version: 62, config: { ...state.config, settings }, content };
}

/**
 * Keeps a save from before waste playing without it until its player turns it on, and gives the
 * playable city's government the urban-services power that builds depots and landfills.
 */
function migrateV62(state: WorldStateV62): WorldStateV63 {
	let settings = { ...state.config.settings, waste: "off" as const };
	let governments = { ...state.governments };
	let player = governments[state.player.government];
	if (player !== undefined && !player.powers.includes("urban-services")) {
		governments[player.id] = { ...player, powers: [...player.powers, "urban-services"] };
	}
	return { ...state, version: 63, config: { ...state.config, settings }, governments };
}

/**
 * Version 63 had no bus lines: the save's content takes the core pack's transport types, so the
 * city can build a bus depot and draw lines; it runs none until it does.
 */
function migrateV63(state: WorldStateV63): WorldStateV64 {
	let buildings = { ...state.content.buildings };
	for (let [id, type] of Object.entries(coreContent().buildings)) {
		if (type.category === "transport" && buildings[id] === undefined)
			buildings[id] = structuredClone(type);
	}
	return { ...state, version: 64, content: { ...state.content, buildings } };
}

/**
 * Gives a save every core waste building its catalog lacks, so a city that starts its own
 * collection can build depots, landfills and the sorting plant the game now offers.
 */
function migrateV64(state: WorldStateV64): WorldStateV65 {
	let buildings = { ...state.content.buildings };
	for (let [id, type] of Object.entries(coreContent().buildings)) {
		if (type.category === "waste" && buildings[id] === undefined) {
			buildings[id] = structuredClone(type);
		}
	}
	return { ...state, version: 65, content: { ...state.content, buildings } };
}

/**
 * Version 65 let only drivers ride the buses: the migrated game keeps that rule, which its
 * player may switch to everyone.
 */
function migrateV65(state: WorldStateV65): WorldStateV66 {
	let settings = { ...state.config.settings, transitRiders: "drivers" as const };
	return { ...state, version: 66, config: { ...state.config, settings } };
}

/** Keeps a save from before commutes were judged playing without them, as it always has. */
function migrateV66(state: WorldStateV66): WorldStateV67 {
	let settings = { ...state.config.settings, commuteOpinion: "ignored" as const };
	return { ...state, version: 67, config: { ...state.config, settings } };
}

/**
 * Version 67 let a city spend its land premiums on anything: the migrated game keeps that rule,
 * which its player may switch to keeping them for building, and every government gets an empty
 * capital fund for when it does.
 */
function migrateV67(state: WorldStateV67): WorldStateV68 {
	let settings = { ...state.config.settings, landIncome: "spendable" as const };
	let accounts = { ...state.accounts };
	for (let government of Object.values(state.governments)) {
		let treasury = accounts[government.account];
		let fund = treasury === undefined ? null : capitalFundFor(treasury);
		if (fund !== null) accounts[fund.id] ??= fund;
	}
	return { ...state, version: 68, config: { ...state.config, settings }, accounts };
}

/** Version 68's roads wore without the waste trucks: the migrated game keeps that wear. */
function migrateV68(state: WorldStateV68): WorldStateV69 {
	let settings = { ...state.config.settings, truckWear: "off" as const };
	return { ...state, version: 69, config: { ...state.config, settings } };
}

/**
 * Version 69 had no lots: its buildings stay where they stand, and on loading the zoned land no
 * building could use joins the lots beside it, as `World.fromJSON` settles.
 */
function migrateV69(state: WorldStateV69): WorldStateV70 {
	return { ...state, version: 70 };
}

/** The first save version whose buildings hold lots; an older one settles them on loading. */
const LOTS_VERSION = 70;

/** Version 70's segments carry no street: the migrated game numbers every street it has. */
function migrateV70(state: WorldStateV70): WorldStateV71 {
	let segments: Record<string, RoadSegment> = {};
	for (let [id, segment] of Object.entries(state.roads.segments)) {
		segments[id] = { street: "", ...segment };
	}
	let roads = { nodes: state.roads.nodes, segments };
	numberStreets(roads);
	return { ...state, version: 71, roads };
}

/**
 * Moves a version-71 save forward: it keeps paying the City of Buenos Aires' wages, as it did.
 */
function migrateV71(state: WorldStateV71): WorldStateV72 {
	let settings = { ...state.config.settings, wageLevel: "city" as const };
	return { ...state, version: 72, config: { ...state.config, settings } };
}

/** Moves a version-72 save forward: everyone keeps putting up with uncollected waste alike. */
function migrateV72(state: WorldStateV72): WorldStateV73 {
	let settings = { ...state.config.settings, wasteTolerance: "everyone" as const };
	return { ...state, version: 73, config: { ...state.config, settings } };
}

/**
 * Moves a version-73 save forward: no government levies a property tax, and land keeps its value
 * on every home renting at list price, as it did.
 */
function migrateV73(state: WorldStateV73): WorldStateV74 {
	let settings = {
		...state.config.settings,
		propertyTax: "none" as const,
		landValuation: "list-rent" as const,
	};
	let governments = Object.fromEntries(
		Object.entries(state.governments).map(([id, government]) => [
			id,
			{
				...government,
				taxRates: {
					...government.taxRates,
					property1: 0,
					property2: 0,
					property3: 0,
					property4: 0,
					property5: 0,
				},
			},
		]),
	);
	return { ...state, version: 74, governments, config: { ...state.config, settings } };
}

/** Moves a version-74 save forward: it keeps playing without street litter. */
function migrateV74(state: WorldStateV74): WorldStateV75 {
	let settings = { ...state.config.settings, streetLitter: "off" as const };
	return { ...state, version: 75, config: { ...state.config, settings } };
}

/** Version 75's peak hour held commutes alone on the BPR curve: the migrated game keeps it. */
function migrateV75(state: WorldStateV75): WorldState {
	let settings = { ...state.config.settings, traffic: "light" as const };
	return { ...state, version: 76, config: { ...state.config, settings } };
}

/** `content` with every core water type it lacks, so a save can build what the game now offers. */
function withCoreWaterTypes<Content extends WorldState["content"]>(content: Content): Content {
	let buildings = { ...content.buildings };
	for (let [id, type] of Object.entries(coreContent().buildings)) {
		if (type.category === "water" && buildings[id] === undefined)
			buildings[id] = structuredClone(type);
	}
	return { ...content, buildings };
}

/** `rates` with every kind the government does not levy at zero, so no rate stands unused. */
function leviedRates(rates: TaxRates, levies: ReadonlyArray<TaxKind>): TaxRates {
	let rate = (kind: TaxKind) => (levies.includes(kind) ? rates[kind] : 0);
	return {
		income: rate("income"),
		business: rate("business"),
		property1: rate("property1"),
		property2: rate("property2"),
		property3: rate("property3"),
		property4: rate("property4"),
		property5: rate("property5"),
	};
}

/** The map size whose area is nearest a map of `width` by `height` tiles. */
function nearestMapSize(width: number, height: number): MapSize {
	let area = width * height;
	let sizes = Object.entries(MAP_SIZES) as Array<[MapSize, { width: number; height: number }]>;
	let gap = ([, size]: [MapSize, { width: number; height: number }]) =>
		Math.abs(Math.log(size.width * size.height) - Math.log(area));
	return sizes.reduce((best, entry) => (gap(entry) < gap(best) ? entry : best))[0];
}

/**
 * Version 26 had nothing under its map: it gets the scenario's deposits for its size, full and
 * surveyed as the scenario says, since nothing has been extracted from them yet.
 */
function migrateV26(state: WorldStateV26): WorldStateV27 {
	let { width, height } = state.config;
	return { ...state, version: 27, deposits: depositsFor(BUENOS_AIRES_DEPOSITS, width, height) };
}

/**
 * Version 17 saved the transport layer itself; the migrated world traces it into nodes and
 * segments, streets owned by the player and highways by the funding government, so every
 * component and building access stays as it was.
 */
function migrateV17(state: WorldStateV17): WorldStateV18 {
	let { transport, ...layers } = state.layers;
	let elevation = TileLayer.fromJSON(state.layers.elevation);
	let nextId = state.nextId;
	let roads = traceRoads({
		transport: TileLayer.fromJSON(transport),
		previous: emptyRoads(),
		anchors: state.connections.map((connection) => connection.tile),
		groundAt: (point) => elevation.get(point) * state.config.elevationStep,
		ownerOf: (road) => roadOwner(state, road),
		nextId: (prefix) => `${prefix}-${nextId++}`,
	});
	return { ...state, version: 18, layers, roads, nextId };
}

/** The government that owns a road of a transport-layer class when it is laid. */
function roadOwner(
	state: Pick<WorldState, "governments" | "accounts" | "player">,
	road: number,
): string {
	if (road !== ROAD.highway) return state.player.government;
	let funder = Object.values(state.governments).find(
		(government) => state.accounts[government.account]?.unbounded === true,
	);
	return funder?.id ?? state.player.government;
}

/**
 * Version 16 kept no providers; each school and clinic gets a public one at the next day's
 * allocation, so the city keeps every seat and bed it had.
 */
function migrateV16(state: WorldStateV16): WorldStateV17 {
	return { ...state, version: 17, providers: {} };
}

/**
 * Version 15 kept no content: it was founded on the core pack, so it keeps the core content as
 * it stands when the save is first opened, and plays by that copy from then on.
 */
function migrateV15(state: WorldStateV15): WorldStateV16 {
	return { ...state, version: 16, content: structuredClone(coreContent()) };
}

/**
 * Version 14 had the player's government collect every tax: it keeps levying both kinds, the
 * others levy none and nothing is shared, so the save's books stay as they were.
 */
function migrateV14(state: WorldStateV14): WorldStateV15 {
	let governments = Object.fromEntries(
		Object.entries(state.governments).map(([id, government]) => {
			let levies: TaxKind[] = id === state.player.government ? ["income", "business"] : [];
			return [id, { ...government, levies }];
		}),
	);
	let settings = { ...state.config.settings, taxAssignment: "local" as const };
	let config = { ...state.config, settings };
	return { ...state, version: 15, config, governments, revenueSharing: [] };
}

/**
 * Version 13 had no weather: the world takes the default climate and draws the month under way on
 * a fresh `climate` stream, exactly as a founding does, so a save from the first minute migrates
 * to the world a new game of the same seed starts as.
 */
function migrateV13(state: WorldStateV13): WorldStateV14 {
	let config = { ...state.config, climate: DEFAULT_CONFIG.climate };
	let stream = createRandom(`${config.seed}:climate`);
	let month = Math.floor((state.time % YEAR) / MONTH);
	let weather = drawWeather(config.climate, config.settings, month, state.time / DAY, stream);
	let random = { ...state.random, climate: stream.state() };
	return { ...state, version: 14, config, weather, random };
}

/** Version 12 governments could not borrow, so every one starts with no loans. */
function migrateV12(state: WorldStateV12): WorldStateV13 {
	return { ...state, version: 13, debt: { loans: {}, revenue: {} } };
}

/**
 * Version 11 residents held no qualifications, so each band takes the mix typical of its ages:
 * the city keeps its people and gains the teachers, nurses and graduates such a city has.
 */
function migrateV11(state: WorldStateV11): WorldStateV12 {
	let population = Object.fromEntries(
		Object.entries(state.population).map(([id, { cohorts }]) => [
			id,
			{ cohorts, qualified: seedQualified(cohorts, AGE_BANDS) },
		]),
	);
	return { ...state, version: 12, population };
}

/** Version 10 kept one meter that billing reset; its readings become the month being measured. */
function migrateV10(state: WorldStateV10): WorldStateV11 {
	let meter = { current: state.meter, closed: { ...emptyMeter(), month: 0 } };
	return { ...state, version: 11, meter };
}

/** A meter with nothing measured. */
export function emptyMeter(): UtilityMeter {
	return { importedKWh: 0, importedWater: 0, electricityByAccount: {}, waterByAccount: {} };
}

/** Version 9 governments had no policies, so each starts with none in force. */
function migrateV9(state: WorldStateV9): WorldStateV10 {
	let governments = Object.fromEntries(
		Object.entries(state.governments).map(([id, government]) => [
			id,
			{ ...government, policies: {} },
		]),
	);
	return { ...state, version: 10, governments };
}

/**
 * Version 8 had no settings and let nothing constrain the player, so the migrated world plays by
 * the Sandbox preset, the one whose rules match what it already did.
 */
function migrateV8(state: WorldStateV8): WorldStateV9 {
	return { ...state, version: 9, config: { ...state.config, settings: { ...PRESETS.sandbox } } };
}

/** Version 7 kept no history; the migrated world starts one with the next closed month. */
function migrateV7(state: WorldStateV7): WorldStateV8 {
	return {
		...state,
		version: 8,
		config: { ...state.config, historyMonths: DEFAULT_CONFIG.historyMonths },
		history: [],
	};
}

/**
 * Version 6 drew migrants with fixed appeal factors and staffed the first businesses with a fixed
 * founding crew; the migrated world takes the default migration settings, regional labour pool
 * and service prices, and counts its inbound commuters from the next census.
 */
function migrateV6(state: WorldStateV6): WorldStateV7 {
	let { connections, migration, prices } = DEFAULT_CONFIG;
	return {
		...state,
		version: 7,
		config: {
			...state.config,
			migration: { ...migration },
			connections: { ...state.config.connections, regionalLabor: connections.regionalLabor },
			prices: {
				...state.config.prices,
				schoolShortfall: prices.schoolShortfall,
				healthcareShortfall: prices.healthcareShortfall,
				recreationValue: prices.recreationValue,
			},
		},
		stats: { ...state.stats, inboundCommuters: 0 },
	};
}

/**
 * Version 5 kept balances and the ledger in currency units, with float remainders; each amount
 * becomes whole centavos, rounded half to even, so the world's money moves by under a centavo
 * per account and entry.
 */
function migrateV5(state: WorldStateV5): WorldStateV6 {
	let accounts = Object.fromEntries(
		Object.entries(state.accounts).map(([id, account]) => [
			id,
			{ ...account, balance: toCentavos(account.balance) },
		]),
	);
	return {
		...state,
		version: 6,
		accounts,
		ledger: {
			current: ledgerInCentavos(state.ledger.current),
			previous: ledgerInCentavos(state.ledger.previous),
		},
	};
}

/** One side of a ledger with every entry in whole centavos. */
function ledgerInCentavos(side: Ledger["current"]): Ledger["current"] {
	return Object.fromEntries(
		Object.entries(side).map(([account, entries]) => [
			account,
			Object.fromEntries(
				Object.entries(entries).map(([reason, amount]) => [reason, toCentavos(amount)]),
			),
		]),
	);
}

/** Version 4 booked no population flows; the migrated world starts booking from its next change. */
function migrateV4(state: WorldStateV4): WorldStateV5 {
	return { ...state, version: 5, populationFlows: { current: {}, previous: {} } };
}

/** Version 3 kept the road climb limit and the reclaimed water depth fixed; they take the defaults. */
function migrateV3(state: WorldStateV3): WorldStateV4 {
	return {
		...state,
		version: 4,
		config: {
			...state.config,
			roadMaxClimb: DEFAULT_CONFIG.roadMaxClimb,
			reclaimedWaterDepth: DEFAULT_CONFIG.reclaimedWaterDepth,
		},
	};
}

/**
 * Version 1 priced rent per resident, which has no equivalent per m² of dwelling, so rent takes
 * the default price; flat per-resident spending gives way to spending from income.
 */
function migrateV1(state: WorldStateV1): WorldStateV2 {
	let { rent: _rent, consumption: _consumption, ...prices } = state.config.prices;
	return {
		...state,
		version: 2,
		config: {
			...state.config,
			prices: { ...prices, rentPerSquareMeter: DEFAULT_CONFIG.prices.rentPerSquareMeter },
		},
	};
}

/**
 * Version 2's elevation was unitless noise. It becomes gently rolling land of
 * {@link LEGACY_RELIEF} metres at the default step; water stays water at its rescaled surface,
 * except a body that reaches the map's edge, which becomes sea at sea level.
 */
function migrateV2(state: WorldStateV2): WorldStateV3 {
	let step = DEFAULT_CONFIG.elevationStep;
	let terrain = TileLayer.fromJSON(state.layers.terrain);
	let elevation = TileLayer.fromJSON(state.layers.elevation);
	let sea = edgeWater(terrain);
	for (let y = 0; y < elevation.height; y++) {
		for (let x = 0; x < elevation.width; x++) {
			let point = { x, y };
			let metres = LEGACY_RELIEF.from + (elevation.get(point) / 255) * LEGACY_RELIEF.span;
			elevation.set(point, sea.has(tileKey(point)) ? 0 : levelFor(metres, step));
		}
	}
	return {
		...state,
		version: 3,
		layers: { ...state.layers, elevation: elevation.toJSON() },
		config: {
			...state.config,
			elevationStep: step,
			prices: {
				...state.config.prices,
				earthworks: DEFAULT_CONFIG.prices.earthworks,
				reclamation: DEFAULT_CONFIG.prices.reclamation,
			},
		},
	};
}

/** The metres a version 2 save's 0–255 elevation spans once it has units. */
const LEGACY_RELIEF = { from: 4, span: 31 } as const;

/** Every water tile joined, through other water, to a water tile on the map's edge. */
function edgeWater(terrain: TileLayer): Set<string> {
	let found = new Set<string>();
	let queue: Point[] = [];
	for (let y = 0; y < terrain.height; y++) {
		for (let x = 0; x < terrain.width; x++) {
			let edge = x === 0 || y === 0 || x === terrain.width - 1 || y === terrain.height - 1;
			if (edge && terrain.get({ x, y }) === TERRAIN.water) queue.push({ x, y });
		}
	}
	for (let point of queue) found.add(tileKey(point));
	for (let head = 0; head < queue.length; head++) {
		let current = queue[head];
		if (current === undefined) break;
		for (let next of neighbors(current)) {
			if (!terrain.inBounds(next) || terrain.get(next) !== TERRAIN.water) continue;
			if (found.has(tileKey(next))) continue;
			found.add(tileKey(next));
			queue.push(next);
		}
	}
	return found;
}

/** The world's live state; serialize with `toJSON`, rebuild with `World.fromJSON`. */
export class World {
	/** The saved state, minus the layers and random streams this object keeps live. */
	readonly data: Omit<WorldState, "layers" | "random">;
	readonly layers: Record<LayerName, TileLayer>;
	readonly changes = new ChangeLog();
	/** Each system's latest record of what it measured and decided; runtime only, never saved. */
	readonly diagnostics: Diagnostics = emptyDiagnostics();
	/** The content this world plays by, as its save holds it, frozen for the run. */
	readonly content: ContentSet;
	#random = new Map<string, SeededRandom>();
	/** Building ids by row-major tile index, for map reads at every tile of a large city. */
	#occupancy = new Map<number, string>();
	/** Building ids by the row-major index of each yard tile, built on first use. Runtime only. */
	#yards: Map<number, string> | null = null;
	#network: RoadGraph | null = null;
	#utilityLayers = new Map<UtilityNetwork, TileLayer>();
	#utilityGraphs = new Map<UtilityNetwork, UtilityGraph>();
	#revision = 0;
	#groundRevision = 0;
	#territoryRevision = 0;
	#vegetationRevision = 0;
	#planRevision = 0;
	#workforceRevision = 0;
	#buildingCount: number | null = null;
	#buildingList: Building[] | null = null;

	private constructor(
		data: Omit<WorldState, "layers" | "random">,
		layers: Record<LayerName, TileLayer>,
		random: Map<string, SeededRandom>,
	) {
		this.data = data;
		this.content = deepFreeze(data.content);
		this.layers = layers;
		this.#random = random;
		for (let building of Object.values(data.buildings)) this.#index(building);
	}

	/**
	 * Founds a world: generates terrain from the seed, lays the regional highway in from the west
	 * edge, builds the scenario's territories and governments, and funds the city's treasury and
	 * developers by transfers from their funders, so the money supply is accounted from minute 0.
	 */
	static create(
		config: WorldConfig = DEFAULT_CONFIG,
		scenario: Scenario = ARGENTINA,
		content: ContentSet = coreContent(),
	): World {
		let layers = {
			terrain: new TileLayer(config.width, config.height),
			elevation: new TileLayer(config.width, config.height),
			vegetation: new TileLayer(config.width, config.height),
			zoning: new TileLayer(config.width, config.height),
			density: new TileLayer(config.width, config.height),
			transport: new TileLayer(config.width, config.height),
			soil: new TileLayer(config.width, config.height),
			territory: new TileLayer(config.width, config.height),
		};
		let random = new Map<string, SeededRandom>();
		let root = createRandom(config.seed);
		let highwayRow = Math.floor(config.height / 2);
		generateTerrain(layers, root.derive("terrain"), {
			highwayRow,
			elevationStep: config.elevationStep,
		});

		let playable = scenario.territories.find((territory) => territory.playable === true);
		let player = scenario.governments.find((government) => government.player === true);
		let funder = scenario.governments.find((government) => government.funder === true);
		if (playable === undefined || player === undefined || funder === undefined) {
			throw new TypeError(
				`Scenario ${scenario.name} needs a playable territory, player and funder`,
			);
		}

		let bounds = { x: 0, y: 0, width: config.width, height: config.height };
		let territories = Object.fromEntries(
			scenario.territories.map((territory) => [
				territory.id,
				{
					id: territory.id,
					kind: territory.kind,
					name: territory.name,
					...(territory.shortName === undefined ? {} : { shortName: territory.shortName }),
					parent: territory.parent,
					...(territory.playable === true ? { bounds } : {}),
				},
			]),
		);
		let accounts: Record<string, Account> = {
			[CITY_ACCOUNTS.external]: {
				id: CITY_ACCOUNTS.external,
				name: "External market",
				balance: 0,
				unbounded: true,
			},
			[CITY_ACCOUNTS.households]: {
				id: CITY_ACCOUNTS.households,
				name: "Households",
				balance: 0,
				unbounded: false,
			},
			[CITY_ACCOUNTS.businesses]: {
				id: CITY_ACCOUNTS.businesses,
				name: "Businesses and developers",
				balance: 0,
				unbounded: false,
			},
		};
		let shared = config.settings.taxAssignment === "shared";
		let levies = (government: Scenario["governments"][number]): TaxKind[] => {
			let kinds: TaxKind[] = [...government.levies];
			if (!shared)
				kinds = government.player === true ? ["income", "business", ...PROPERTY_BANDS] : [];
			return config.settings.propertyTax === "levied"
				? kinds
				: kinds.filter((kind) => !isPropertyBand(kind));
		};
		let governments = Object.fromEntries(
			scenario.governments.map((government) => {
				let account = `a-${government.id}`;
				accounts[account] = {
					id: account,
					name: government.name,
					balance: 0,
					unbounded: government.funder === true,
				};
				let fund = capitalFundFor(accounts[account]);
				if (fund !== null) accounts[fund.id] = fund;
				return [
					government.id,
					{
						id: government.id,
						name: government.name,
						jurisdiction: government.jurisdiction,
						powers: [...government.powers],
						account,
						taxRates: leviedRates(government.taxRates, levies(government)),
						levies: levies(government),
						policies: {},
						...(government.members === undefined ? {} : { members: [...government.members] }),
					},
				];
			}),
		);

		let aggregates = Object.fromEntries(
			scenario.aggregates.map((seed) => [seed.territory, foundAggregate(seed)]),
		);
		for (let city of Object.values(aggregates)) {
			let name = territories[city.territory]?.name ?? city.territory;
			for (let [role, account] of Object.entries(city.accounts)) {
				let label = role === "households" ? "Households" : "Businesses";
				accounts[account] = {
					id: account,
					name: `${label} of ${name}`,
					balance: 0,
					unbounded: false,
				};
			}
		}

		enactAtFounding({ governments, territories }, playable.id, scenario.policies ?? []);

		let highwayEnd = { x: highwayLength(layers.terrain, highwayRow), y: highwayRow };
		let start = startArea(config.width, config.height, highwayEnd);
		let limited =
			config.settings.cityLimits !== "open" &&
			(start.width < config.width || start.height < config.height);
		let around = surroundingTerritory(territories, playable.id, Object.values(aggregates));
		let limits: CityLimits | undefined = limited
			? { territories: [playable.id, around] }
			: undefined;
		if (limits !== undefined) {
			layers.territory = new TileLayer(config.width, config.height, 1);
			for (let tile of rectTiles(start)) layers.territory.set(tile, 0);
			let centre = {
				x: Math.floor(start.x + start.width / 2),
				y: Math.floor(start.y + start.height / 2),
			};
			if (config.settings.cityLimits === "neighbours") {
				let laid = layNeighbourBands(
					layers.territory,
					layers.terrain,
					limits,
					centre,
					Object.values(aggregates),
				);
				if (laid) limits.centre = centre;
			}
		}

		let roadTile = { x: 0, y: highwayRow };
		let world = new World(
			{
				version: 76,
				config,
				content,
				time: 0,
				nextId: 1,
				nextEventSeq: 1,
				territories,
				governments,
				player: { government: player.id },
				city: {
					municipality: `a-${player.id}`,
					households: CITY_ACCOUNTS.households,
					businesses: CITY_ACCOUNTS.businesses,
					external: CITY_ACCOUNTS.external,
				},
				accounts,
				buildings: {},
				roads: emptyRoads(),
				utilities: emptyUtilities(),
				governance: { streaks: {}, decisions: [], fiscal: {} },
				aggregates,
				agreements: {},
				opinion: { expectations: {}, governments: {} },
				chambers: Object.fromEntries(
					(scenario.chambers ?? []).map((seed) => [
						seed.id,
						foundChamber(seed, config.settings.startYear, 0),
					]),
				),
				bills: {},
				connections: [
					{ id: "x-road", kind: "road", tile: roadTile },
					{ id: "x-electricity", kind: "electricity", tile: roadTile },
					{ id: "x-water", kind: "water", tile: roadTile },
				],
				population: {
					[playable.id]: { cohorts: emptyCohorts(), qualified: emptyQualified(AGE_BANDS.length) },
				},
				events: [],
				ledger: { current: {}, previous: {} },
				populationFlows: { current: {}, previous: {} },
				meter: { current: emptyMeter(), closed: { ...emptyMeter(), month: 0 } },
				stats: emptyStats(),
				history: [],
				debt: { loans: {}, revenue: {} },
				providers: {},
				advances: [],
				schools: [],
				revenueSharing: shared ? structuredClone(scenario.revenueSharing) : [],
				weather: normalWeather(config.climate, 0),
				...groundwaterFor(config, 0),
				deposits: depositsFor(BUENOS_AIRES_DEPOSITS, config.width, config.height),
				floods: [],
				neighbourhoods: [],
				exportMarket: { jobs: config.connections.industrialMarket },
				...(limits === undefined ? {} : { limits }),
			},
			layers,
			random,
		);
		world.#random.set("root", root);
		generateSoil(
			groundOf(layers.terrain, layers.elevation, config.elevationStep),
			world.random("soil"),
			(point, code) => layers.soil.set(point, code),
		);
		if (config.groundwater === true) {
			let deep = wellAquifer(world.data.aquifers);
			if (deep !== undefined) {
				deep.yields = generateGroundwaterMap(
					config.width,
					config.height,
					config.tileSizeMeters,
					(point) => isSea(world, point),
					world.random("groundwater"),
				);
			}
		}
		world.data.weather = drawWeather(
			config.climate,
			config.settings,
			0,
			0,
			world.random("climate"),
		);

		let highway = Array.from({ length: highwayEnd.x }, (_, x) => ({ x, y: highwayRow }));
		for (let tile of highway) world.setTile("transport", tile, ROAD.highway);
		let lineOwner = roadOwner(world.data, ROAD.highway);
		for (let kind of NETWORKS) {
			let design = kind.designs[0]?.id ?? null;
			if (!kind.alongStreets || !networkOn(config.settings, kind.id)) continue;
			world.setUtilities(kind.id, highway, design, lineOwner);
		}
		let grant = toCentavos(config.startingFunds);
		world.transfer(`a-${funder.id}`, `a-${player.id}`, grant, "founding-grant");
		world.transfer(
			CITY_ACCOUNTS.external,
			CITY_ACCOUNTS.businesses,
			toCentavos(config.startingInvestment),
			"investment",
		);
		let reserves = foundingReserves(world.data, Object.values(aggregates));
		for (let [account, reserve] of Object.entries(reserves)) {
			world.transfer(CITY_ACCOUNTS.external, account, reserve, "founding-reserve");
		}
		if (config.settings.waste === "collected") beginWaste(world);
		world.changes.flush();
		return world;
	}

	/**
	 * Rebuilds a live world from a saved state, positioned exactly where it was saved. An older
	 * save is migrated to the current shape first.
	 */
	static fromJSON(state: SavedWorldState): World {
		let copy = repairState(migrateState(structuredClone(state)));
		let saved = Object.fromEntries(
			LAYER_NAMES.map((name) => [name, TileLayer.fromJSON(copy.layers[name])]),
		) as Record<SavedLayerName, TileLayer>;
		let transport = new TileLayer(copy.config.width, copy.config.height);
		paintRoads(copy.roads, transport);
		let territory =
			copy.layers.territory === undefined
				? new TileLayer(copy.config.width, copy.config.height)
				: TileLayer.fromJSON(copy.layers.territory);
		let layers = { ...saved, transport, territory };
		let random = new Map(
			Object.entries(copy.random).map(([name, saved]) => [name, restoreRandom(saved)]),
		);
		let { layers: _layers, random: _random, ...data } = copy;
		let world = new World(data, layers, random);
		if (state.version < LOTS_VERSION) {
			settleLots(world);
			world.changes.flush();
		}
		return world;
	}

	/** The world as plain JSON, a deep copy that later mutations leave untouched. */
	toJSON(): WorldState {
		let random = Object.fromEntries(
			[...this.#random.keys()].sort().map((name) => [name, this.random(name).state()]),
		);
		let layers = Object.fromEntries(
			LAYER_NAMES.map((name) => [name, this.layers[name].toJSON()]),
		) as WorldState["layers"];
		if (this.data.limits !== undefined) layers.territory = this.layers.territory.toJSON();
		return structuredClone({ ...this.data, random, layers });
	}

	/**
	 * The named random stream, created from the world seed and the name on first use. Each
	 * system draws from its own stream, so extra draws in one leave every other unchanged.
	 */
	random(name: string): SeededRandom {
		let stream = this.#random.get(name);
		if (stream === undefined) {
			stream = createRandom(`${this.data.config.seed}:${name}`);
			this.#random.set(name, stream);
		}
		return stream;
	}

	/** A new id with `prefix`, from a counter in the state, so replays allocate the same ids. */
	nextId(prefix: string): string {
		let id = `${prefix}-${this.data.nextId}`;
		this.data.nextId++;
		return id;
	}

	/** The map's bounds. */
	get bounds(): Rect {
		return { x: 0, y: 0, width: this.data.config.width, height: this.data.config.height };
	}

	/** The territory the map covers in detail, which owns the city's population. */
	get municipality(): string {
		let government = this.data.governments[this.data.player.government];
		return government?.jurisdiction ?? "";
	}

	/** The building standing on `point`, if any. */
	buildingAt(point: Point): Building | undefined {
		let id = this.#occupancy.get(this.#tileIndex(point));
		return id === undefined ? undefined : this.data.buildings[id];
	}

	/** The building whose yard holds `point`, if any. */
	yardAt(point: Point): Building | undefined {
		let id = this.#yardIndex().get(this.#tileIndex(point));
		return id === undefined ? undefined : this.data.buildings[id];
	}

	/** How many buildings stand, under construction or not. */
	buildingCount(): number {
		return (this.#buildingCount ??= this.#listBuildings().length);
	}

	/**
	 * Replaces `building`'s yard with `tiles`, row-major indexes, packed into rectangles; an empty
	 * list leaves the lot as the footprint. Keeps the yard index current and reports the building.
	 */
	setYard(building: Building, tiles: Iterable<number>) {
		let width = this.data.config.width;
		let yards = this.#yardIndex();
		for (let index of yardIndexes(building, width)) {
			if (yards.get(index) === building.id) yards.delete(index);
		}
		let yard = encodeYard(tiles, width);
		if (yard.length === 0) delete building.yard;
		else building.yard = yard;
		for (let index of yardIndexes(building, width)) yards.set(index, building.id);
		this.#revision += 1;
		this.touchBuilding(building);
	}

	/** Whether no building stands on any tile of `rect`. */
	isFree(rect: Rect): boolean {
		for (let tile of rectTiles(rect)) {
			if (this.#occupancy.has(this.#tileIndex(tile)) || this.hasLine(tile)) return false;
		}
		return true;
	}

	/** Whether any utility network runs on `tile`, which keeps buildings off it. */
	hasLine(tile: Point): boolean {
		for (let network of UTILITY_NETWORKS) {
			if (this.utilityLayer(network).get(tile) !== 0) return true;
		}
		return false;
	}

	/** A network's tiles, 1 where a line runs, painted from its saved lines on first use. */
	utilityLayer(network: UtilityNetwork): TileLayer {
		let layer = this.#utilityLayers.get(network);
		if (layer === undefined) {
			let { width, height } = this.data.config;
			layer = new TileLayer(width, height, 0, this.layers.terrain.chunkSize);
			paintUtility(network, this.data.utilities[network], layer);
			this.#utilityLayers.set(network, layer);
		}
		return layer;
	}

	/** A network's graph, rebuilt on first use after any of its lines changed. */
	utilityNetwork(network: UtilityNetwork): UtilityGraph {
		let graph = this.#utilityGraphs.get(network);
		if (graph === undefined) {
			let { width, height } = this.data.config;
			graph = NetworkGraph.build(this.data.utilities[network], width, height);
			this.#utilityGraphs.set(network, graph);
		}
		return graph;
	}

	/**
	 * The component of a network the region supplies: where its own connection enters, or the
	 * highway's entry for a network that has none.
	 */
	regionalUtilityComponent(network: UtilityNetwork): number | null {
		let entry = this.regionalUtilityEntry(network);
		return entry === null ? null : this.utilityNetwork(network).componentOf(entry);
	}

	/** Where the region's supply of a network enters: its own connection, or the highway's. */
	regionalUtilityEntry(network: UtilityNetwork): Point | null {
		let { connections } = this.data;
		let entry =
			connections.find((connection) => connection.kind === network) ??
			connections.find((connection) => connection.kind === "road");
		return entry?.tile ?? null;
	}

	/**
	 * Lays a network's line of `design` on every tile at once, or removes it with null, tracing it
	 * a single time; a newly laid segment belongs to `owner`, and segments it extends keep theirs.
	 */
	setUtilities(
		network: UtilityNetwork,
		points: Iterable<Point>,
		design: string | null,
		owner: string,
	) {
		let layer = this.utilityLayer(network);
		let code = design === null ? 0 : designCode(networkKind(network), design);
		let changed = false;
		for (let point of points) {
			if (!layer.inBounds(point) || layer.get(point) === code) continue;
			layer.set(point, code);
			changed = true;
		}
		if (!changed) return;
		this.#revision += 1;
		let previous = this.data.utilities[network];
		this.data.utilities[network] = traceUtility({
			network,
			layer,
			previous,
			anchors: this.data.connections.map((connection) => connection.tile),
			ownerOf: () => owner,
			nextId: (prefix) => this.nextId(prefix),
		});
		this.#utilityGraphs.delete(network);
		if (this.changes.enabled) {
			this.#reportUtilities(network, previous, this.data.utilities[network]);
		}
	}

	/** Reports every node and segment of a network a re-trace created, changed or removed. */
	#reportUtilities(network: UtilityNetwork, before: UtilityLines, after: UtilityLines) {
		for (let [id, node] of Object.entries(after.nodes)) {
			if (sameJSON(before.nodes[id], node)) continue;
			let copy: UtilityNode = structuredClone(node);
			this.changes.push({ type: "utility-node", network, node: copy });
		}
		for (let id of Object.keys(before.nodes)) {
			if (after.nodes[id] !== undefined) continue;
			this.changes.push({ type: "utility-node-removed", network, id });
		}
		for (let [id, segment] of Object.entries(after.segments)) {
			if (sameJSON(before.segments[id], segment)) continue;
			let copy: UtilitySegment = structuredClone(segment);
			this.changes.push({ type: "utility-segment", network, segment: copy });
		}
		for (let id of Object.keys(before.segments)) {
			if (after.segments[id] !== undefined) continue;
			this.changes.push({ type: "utility-segment-removed", network, id });
		}
	}

	/**
	 * Replaces one system's diagnostics record and reports it. Records only observe, so a rule
	 * never reads them back.
	 */
	report<Key extends keyof Diagnostics>(key: Key, value: Diagnostics[Key]) {
		this.diagnostics[key] = value;
		if (this.changes.enabled) {
			let change = { type: "diagnostics", key, value: structuredClone(value) };
			this.changes.push(change as DiagnosticsChange);
		}
	}

	/**
	 * Counts every tile write and every building placed or removed since this object was built,
	 * so a derived figure over the map can tell whether it is still current. Runtime only.
	 */
	get revision(): number {
		return this.#revision;
	}

	/**
	 * Counts writes to the terrain, elevation and soil layers only, so a figure derived from the
	 * ground alone stays current while buildings and roads come and go. Runtime only.
	 */
	get groundRevision(): number {
		return this.#groundRevision;
	}

	/** Counts changes of hands in the territory layer, so what is on offer is derived again. */
	get territoryRevision(): number {
		return this.#territoryRevision;
	}

	/** Counts writes to the vegetation layer, for figures derived from where trees stand. Runtime only. */
	get vegetationRevision(): number {
		return this.#vegetationRevision;
	}

	/**
	 * A counter that moves whenever a tile's zone or density tier changes, and only then, so a
	 * cache of what the plan allows stays valid while buildings come and go.
	 */
	get planRevision(): number {
		return this.#planRevision;
	}

	/**
	 * A counter that moves whenever any building's count of workers changes, so a figure derived
	 * from where the jobs are is derived again within the same minute. Runtime only.
	 */
	get workforceRevision(): number {
		return this.#workforceRevision;
	}

	/** Sets a building's workers, moving `workforceRevision` when the count changes. */
	setWorkers(building: Building, workers: number) {
		if (building.workers === workers) return;
		building.workers = workers;
		this.#workforceRevision += 1;
		this.touchBuilding(building);
	}

	/** Places a building and clears the vegetation under it. */
	addBuilding(building: Building) {
		this.#revision += 1;
		this.#buildingCount = null;
		this.#buildingList = null;
		this.#trimYards(rectTiles(building));
		this.data.buildings[building.id] = building;
		this.#index(building);
		if (this.#yards !== null) {
			for (let index of yardIndexes(building, this.data.config.width))
				this.#yards.set(index, building.id);
		}
		for (let tile of rectTiles(building)) this.setTile("vegetation", tile, 0);
		if (this.changes.enabled) {
			this.changes.push({ type: "building", building: structuredClone(building) });
		}
	}

	/** Reports a building's new state after a system or command changed it in place. */
	touchBuilding(building: Building) {
		if (this.changes.enabled) {
			this.changes.push({ type: "building", building: structuredClone(building) });
		}
	}

	/** Removes a building and frees its tiles. */
	removeBuilding(id: string) {
		let building = this.data.buildings[id];
		if (building === undefined) return;
		this.#revision += 1;
		this.#buildingCount = null;
		this.#buildingList = null;
		for (let tile of rectTiles(building)) this.#occupancy.delete(this.#tileIndex(tile));
		if (this.#yards !== null) {
			for (let index of yardIndexes(building, this.data.config.width)) {
				if (this.#yards.get(index) === id) this.#yards.delete(index);
			}
		}
		delete this.data.buildings[id];
		this.changes.push({ type: "building-removed", id });
	}

	/**
	 * Every building, in the order they were built, as a fresh array the caller may change. Writes
	 * go through `addBuilding` and `removeBuilding`, which keep the list current.
	 */
	buildings(): Building[] {
		return this.#listBuildings().slice();
	}

	/** The buildings record's values, kept from one placement or removal to the next. */
	#listBuildings(): Building[] {
		return (this.#buildingList ??= Object.values(this.data.buildings));
	}

	/** Writes a tile and reports it; a write that changes nothing is skipped. */
	setTile(layer: LayerName, point: Point, value: number) {
		let target = this.layers[layer];
		if (!target.inBounds(point) || target.get(point) === value) return;
		this.#revision += 1;
		if (GROUND_LAYERS.has(layer)) this.#groundRevision += 1;
		if (layer === "vegetation") this.#vegetationRevision += 1;
		if (layer === "territory") this.#territoryRevision += 1;
		if (layer === "zoning" || layer === "density") this.#planRevision += 1;
		target.set(point, value);
		if (layer === "transport") this.#retraceRoads();
		if (takesYard(layer, value)) this.#trimYards([point]);
		this.changes.push({ type: "tiles", layer, tiles: [{ x: point.x, y: point.y, value }] });
	}

	/**
	 * Lays `road` on every tile at once, tracing the network a single time, so a long road or an
	 * upgrade gives its segments ids as one edit would.
	 */
	setRoads(points: Iterable<Point>, road: number) {
		let transport = this.layers.transport;
		let written: Array<{ x: number; y: number; value: number }> = [];
		for (let point of points) {
			if (!transport.inBounds(point) || transport.get(point) === road) continue;
			transport.set(point, road);
			written.push({ x: point.x, y: point.y, value: road });
		}
		if (written.length === 0) return;
		this.#revision += 1;
		this.#retraceRoads();
		if (takesYard("transport", road)) this.#trimYards(written);
		this.changes.push({ type: "tiles", layer: "transport", tiles: written });
	}

	/**
	 * Sets `value` on every tile of `layer` at once, as one change for a renderer, so handing a
	 * whole parcel to a territory costs one message.
	 */
	setTiles(layer: LayerName, points: Iterable<Point>, value: number) {
		let target = this.layers[layer];
		let written: Array<{ x: number; y: number; value: number }> = [];
		for (let point of points) {
			if (!target.inBounds(point) || target.get(point) === value) continue;
			target.set(point, value);
			written.push({ x: point.x, y: point.y, value });
		}
		if (written.length === 0) return;
		this.#revision += 1;
		if (GROUND_LAYERS.has(layer)) this.#groundRevision += 1;
		if (layer === "territory") this.#territoryRevision += 1;
		if (takesYard(layer, value)) this.#trimYards(written);
		this.changes.push({ type: "tiles", layer, tiles: written });
	}

	/** The road graph, rebuilt on first use after any road changed. */
	network(): RoadGraph {
		if (this.#network === null) {
			let { width, height } = this.data.config;
			this.#network = RoadGraph.build(this.data.roads, width, height);
		}
		return this.#network;
	}

	/** Re-traces the saved roads from the transport layer after a road tile changed. */
	#retraceRoads() {
		let step = this.data.config.elevationStep;
		let previous = this.data.roads;
		this.data.roads = traceRoads({
			transport: this.layers.transport,
			previous: this.data.roads,
			anchors: this.data.connections.map((connection) => connection.tile),
			groundAt: (point) => this.layers.elevation.get(point) * step,
			ownerOf: (road) => roadOwner(this.data, road),
			nextId: (prefix) => this.nextId(prefix),
		});
		this.#network = null;
		if (this.changes.enabled) this.#reportRoads(previous, this.data.roads);
	}

	/** Reports every node and segment a re-trace created, changed or removed. */
	#reportRoads(before: Roads, after: Roads) {
		for (let [id, node] of Object.entries(after.nodes)) {
			if (!sameJSON(before.nodes[id], node)) {
				this.changes.push({ type: "road-node", node: structuredClone(node) });
			}
		}
		for (let id of Object.keys(before.nodes)) {
			if (after.nodes[id] === undefined) this.changes.push({ type: "road-node-removed", id });
		}
		for (let segment of Object.values(after.segments)) {
			if (!sameJSON(before.segments[segment.id], segment)) this.touchRoadSegment(segment);
		}
		for (let id of Object.keys(before.segments)) {
			if (after.segments[id] === undefined) {
				this.changes.push({ type: "road-segment-removed", id });
			}
		}
	}

	/** Reports a segment's new state after a command changed it in place. */
	touchRoadSegment(segment: RoadSegment) {
		this.changes.push({ type: "road-segment", segment: structuredClone(segment) });
	}

	/** The road component the regional highway enters through: the city's link to the world. */
	regionalComponent(): number | null {
		let road = this.data.connections.find((connection) => connection.kind === "road");
		return road === undefined ? null : this.network().componentOf(road.tile);
	}

	/**
	 * Moves `amount` whole centavos between accounts and books it on both sides of this month's
	 * ledger. A bounded account pays at most its balance, so the amount moved, which is returned,
	 * can be less; an amount that is no whole positive number of centavos moves nothing.
	 */
	transfer(from: string, to: string, amount: number, reason: string): number {
		let payer = this.data.accounts[from];
		let payee = this.data.accounts[to];
		if (payer === undefined || payee === undefined || from === to) return 0;
		if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
		let moved = payer.unbounded ? amount : Math.max(0, Math.min(amount, payer.balance));
		if (moved === 0) return 0;
		payer.balance -= moved;
		payee.balance += moved;
		this.#book(from, reason, -moved);
		this.#book(to, reason, moved);
		this.changes.push({ type: "account", account: { ...payer } });
		this.changes.push({ type: "account", account: { ...payee } });
		return moved;
	}

	/**
	 * Books people joining or leaving the city under `flow` in this month's population ledger;
	 * every change to the cohorts is booked here, so the population always reconciles.
	 */
	recordPopulation(flow: PopulationFlow, count: number) {
		if (count <= 0) return;
		let current = this.data.populationFlows.current;
		current[flow] = (current[flow] ?? 0) + count;
	}

	/** An account's balance, 0 for an unknown account. */
	balance(account: string): number {
		return this.data.accounts[account]?.balance ?? 0;
	}

	/** Queues an event, keeping the queue ordered by minute and then by when it was queued. */
	schedule(event: Omit<ScheduledEvent, "seq">) {
		let queued = { ...event, seq: this.data.nextEventSeq };
		this.data.nextEventSeq++;
		let events = this.data.events;
		let index = events.findIndex(
			(other) => other.at > queued.at || (other.at === queued.at && other.seq > queued.seq),
		);
		if (index === -1) events.push(queued);
		else events.splice(index, 0, queued);
	}

	/** Removes and returns the events due at or before `time`, in order. */
	takeDueEvents(time: number): ScheduledEvent[] {
		let due: ScheduledEvent[] = [];
		while (this.data.events[0] !== undefined && this.data.events[0].at <= time) {
			let event = this.data.events.shift();
			if (event !== undefined) due.push(event);
		}
		return due;
	}

	/** Every yard's tiles by building id, read from the buildings on first use. */
	#yardIndex(): Map<number, string> {
		if (this.#yards !== null) return this.#yards;
		let width = this.data.config.width;
		let yards = new Map<number, string>();
		for (let building of Object.values(this.data.buildings)) {
			if (building.yard === undefined) continue;
			for (let index of yardIndexes(building, width)) yards.set(index, building.id);
		}
		this.#yards = yards;
		return yards;
	}

	/**
	 * Takes `points` out of whatever yards hold them, for land a road, water, a new zone or a
	 * building has just taken, so a lot only ever holds its own zone's open land.
	 */
	#trimYards(points: Iterable<Point>) {
		let lost = new Map<string, Set<number>>();
		let yards = this.#yardIndex();
		if (yards.size === 0) return;
		for (let point of points) {
			let index = this.#tileIndex(point);
			let id = yards.get(index);
			if (id === undefined) continue;
			let tiles = lost.get(id) ?? new Set<number>();
			tiles.add(index);
			lost.set(id, tiles);
		}
		let width = this.data.config.width;
		for (let [id, tiles] of lost) {
			let building = this.data.buildings[id];
			if (building === undefined) continue;
			this.setYard(
				building,
				yardIndexes(building, width).filter((index) => !tiles.has(index)),
			);
		}
	}

	#index(building: Building) {
		for (let tile of rectTiles(building)) this.#occupancy.set(this.#tileIndex(tile), building.id);
	}

	/** A tile's row-major index, or -1 off the map, where no building stands. */
	#tileIndex(point: Point): number {
		let { width, height } = this.data.config;
		if (point.x < 0 || point.y < 0 || point.x >= width || point.y >= height) return -1;
		return point.y * width + point.x;
	}

	#book(account: string, reason: string, amount: number) {
		let entries = this.data.ledger.current[account] ?? {};
		entries[reason] = (entries[reason] ?? 0) + amount;
		this.data.ledger.current[account] = entries;
	}
}

/** Whether two plain records serialize the same; a missing one never matches. */
function sameJSON(a: unknown, b: unknown): boolean {
	return a !== undefined && JSON.stringify(a) === JSON.stringify(b);
}
