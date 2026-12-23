/**
 * The page's read-only mirror of the world the Web Worker simulates: the tile layers, buildings,
 * indicators, accounts and clock, built from one snapshot and kept current by applying the
 * worker's changes in order. It holds data only; every rule stays in the worker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { Agreement } from "~/app/services/simulation/agreements";
import type { WorldChange } from "~/app/services/simulation/changes";
import type { MonthlyNormal, Weather } from "~/app/services/simulation/climate";
import type { Debt } from "~/app/services/simulation/debt";
import type { Diagnostics } from "~/app/services/simulation/diagnostics";
import type { Point } from "~/app/services/simulation/geometry";
import type { Decision } from "~/app/services/simulation/governance";
import type { Aquifer, RiverMonth } from "~/app/services/simulation/hydrology";
import type { Parcel } from "~/app/services/simulation/land";
import type { Bill, Chamber } from "~/app/services/simulation/legislature";
import type { Neighbourhood, NeighbourhoodLabels } from "~/app/services/simulation/neighbourhoods";
import type { Opinion } from "~/app/services/simulation/opinion";
import type { DredgeUnderWay } from "~/app/services/simulation/river-quality";
import type { RoadSegment, Roads } from "~/app/services/simulation/road-graph";
import type { GameSettings } from "~/app/services/simulation/settings";
import type { RevenueSharingRule } from "~/app/services/simulation/sharing";
import type { StreetNameList } from "~/app/services/simulation/street-names/types";
import type {
	Account,
	Building,
	BusLine,
	CorridorAdvice,
	Government,
	LayerName,
	Ledger,
	MonthlyRecord,
	Provider,
	Stats,
	WorldState,
} from "~/app/services/simulation/types";
import type { Utilities } from "~/app/services/simulation/utility-networks";

import { emptyDiagnostics } from "~/app/services/simulation/diagnostics";
import { rectContains } from "~/app/services/simulation/geometry";
import { DECISIONS_KEPT } from "~/app/services/simulation/governance";
import { TileLayer } from "~/app/services/simulation/layer";
import { toUnits } from "~/app/services/simulation/money";
import { paintRoads, segmentTiles } from "~/app/services/simulation/road-graph";
import { ARGENTINA } from "~/app/services/simulation/scenario";
import { streetNamesFor } from "~/app/services/simulation/streets";

/** What the page knows of the world, enough to draw it and fill the indicators. */
export interface WorldView {
	width: number;
	height: number;
	/** Minutes since the founding. */
	time: number;
	layers: Record<LayerName, TileLayer>;
	buildings: Map<string, Building>;
	stats: Stats;
	accounts: Record<string, Account>;
	governments: Record<string, Government>;
	ledger: Ledger;
	/** Every government's loans, and the revenue the market prices new ones from. */
	debt: Debt;
	/** The rules sharing one government's revenue with others, fixed when the city is founded. */
	revenueSharing: RevenueSharingRule[];
	/** Who runs each school and clinic, by provider id. */
	providers: Record<string, Provider>;
	/** The city's lots and their leases, by parcel id; a parcel back with the city has no lease. */
	parcels: Record<string, Parcel>;
	/** The road graph: junctions and the segments between them, with owner, design and toll. */
	roads: Roads;
	/** Rises with every change to a road segment or junction, so road-derived drawings rebuild. */
	roadsVersion: number;
	/** The street names the city's country offers to suggest; null where it has no list. */
	streetNames: StreetNameList | null;
	/** The city's bus lines by id, as the player drew them, with last week's riders and load. */
	busLines: Record<string, BusLine>;
	/** The bus line the streets advisor proposes, until the player builds or declines it. */
	busCorridor: CorridorAdvice | null;
	utilities: Utilities;
	/** What simulated governments decided on their own, oldest first, as many as the engine keeps. */
	decisions: Decision[];
	/** Every agreement between governments, proposed, active or ended, by id. */
	agreements: Record<string, Agreement>;
	/** The bodies that vote each government's bills, by id, with their blocs and elections. */
	chambers: Record<string, Chamber>;
	/** Bills pending or announced, and those decided within the last year, by id. */
	bills: Record<string, Bill>;
	/** Each government's approval and what residents judged it on, as last measured. */
	opinion: Record<string, Opinion>;
	/** Every named neighbourhood, merged ones included, by id, as the engine last reported it. */
	neighbourhoods: Record<string, Neighbourhood>;
	/**
	 * Where each live neighbourhood's name is drawn, by id, as the engine last placed it; null from
	 * an engine that does not place names, whose names sit on their anchors.
	 */
	neighbourhoodLabels: NeighbourhoodLabels | null;
	/**
	 * The block green's map tile indexes, zoned land no lot can take, drawn as cared-for lawn;
	 * null until the engine first reports it.
	 */
	blockGreen: number[] | null;
	/** The river's dredges under way, with the map columns each spans; empty when none is. */
	riverDredging: DredgeUnderWay[];
	/**
	 * The playable city's everyday name, from the territory its government governs; a save from
	 * before territories carried one reads it from the scenario the city was founded in.
	 */
	cityName: string;
	/** The government the player acts as. */
	player: string;
	/** The account of the player's treasury. */
	treasury: string;
	/** Metres one step of the elevation layer stands for. */
	elevationStep: number;
	/** Metres along one tile's side, which turns an aquifer's storage into a water height. */
	tileSizeMeters: number;
	/** The aquifers under the map, top first, as the engine last reported them. */
	aquifers: Aquifer[];
	/** This month's river flow and what intakes may take of it, in m³ a day. */
	river: RiverMonth;
	/** The month now under way's weather, drawn by the engine as the month begins. */
	weather: Weather;
	/** The climate's twelve monthly normals, January first, which the weather is read against. */
	normals: ReadonlyArray<MonthlyNormal>;
	/** The rules the city was founded under. */
	settings: GameSettings;
	/**
	 * Each system's latest record of why the city is as it is. They are never saved, so a
	 * mirror starts empty and fills as the systems run or when the page asks the worker.
	 */
	diagnostics: Diagnostics;
	/** One record per closed month, oldest first, as long as the world's configured history. */
	history: MonthlyRecord[];
	historyMonths: number;
	/** Bumped by every applied change, so a renderer redraws only when something moved. */
	revision: number;
	/**
	 * Bumped when the terrain, elevation or vegetation layer changes, so the tint of the ground
	 * is repainted only when the ground itself changed.
	 */
	terrainRevision: number;
	/**
	 * The territories of a world whose city has limits, in the order the territory layer indexes
	 * them, the city first; null in an open world, where the city holds every tile.
	 */
	limits: Array<{ id: string; name: string }> | null;
	/** Bumped whenever a tile changes hands, so the map repaints its limits. */
	limitsRevision: number;
}

/** The layers the ground's tint is painted from. */
const GROUND_LAYERS: ReadonlySet<LayerName> = new Set<LayerName>([
	"terrain",
	"elevation",
	"vegetation",
]);

/**
 * A mirror of `state` that takes ownership of it: the view keeps and later mutates the
 * snapshot's own objects, so pass a fresh snapshot that nothing else reads afterwards.
 */
export function createView(state: WorldState): WorldView {
	let transport = new TileLayer(state.config.width, state.config.height);
	paintRoads(state.roads, transport);
	let layers = {
		...Object.fromEntries(
			Object.entries(state.layers).map(([name, data]) => [name, TileLayer.fromJSON(data)]),
		),
		transport,
	} as Record<LayerName, TileLayer>;
	return {
		width: state.config.width,
		height: state.config.height,
		time: state.time,
		layers,
		buildings: new Map(Object.values(state.buildings).map((building) => [building.id, building])),
		stats: state.stats,
		accounts: state.accounts,
		governments: state.governments,
		ledger: state.ledger,
		debt: state.debt,
		revenueSharing: state.revenueSharing,
		providers: state.providers,
		parcels: state.parcels ?? {},
		roads: state.roads,
		roadsVersion: 0,
		streetNames: streetNamesFor(
			state.territories,
			state.governments[state.player.government]?.jurisdiction ?? "",
		),
		busLines: { ...state.transit?.lines },
		busCorridor: state.transit?.corridor ?? null,
		utilities: state.utilities,
		decisions: state.governance.decisions,
		agreements: state.agreements ?? {},
		chambers: state.chambers ?? {},
		bills: state.bills ?? {},
		opinion: state.opinion?.governments ?? {},
		neighbourhoodLabels: null,
		blockGreen: null,
		riverDredging: [],
		neighbourhoods: Object.fromEntries(
			(state.neighbourhoods ?? []).map((entry) => [entry.id, entry]),
		),
		player: state.player.government,
		cityName: iife(() => {
			let city = state.territories[state.governments[state.player.government]?.jurisdiction ?? ""];
			let known = ARGENTINA.territories.find((territory) => territory.id === city?.id);
			return city?.shortName ?? known?.shortName ?? city?.name ?? "";
		}),
		treasury: state.city.municipality,
		elevationStep: state.config.elevationStep,
		tileSizeMeters: state.config.tileSizeMeters,
		aquifers: state.aquifers ?? [],
		river: state.river ?? { flow: 0, allowance: 0 },
		settings: state.config.settings,
		weather: state.weather,
		normals: state.config.climate.months,
		diagnostics: emptyDiagnostics(),
		history: state.history,
		historyMonths: state.config.historyMonths,
		revision: 0,
		terrainRevision: 0,
		limits:
			state.limits === undefined
				? null
				: state.limits.territories.map((id) => {
						let territory = state.territories[id];
						return { id, name: territory?.shortName ?? territory?.name ?? id };
					}),
		limitsRevision: 0,
	};
}

/** Applies the worker's changes in the order they were sent. */
export function applyChanges(view: WorldView, changes: ReadonlyArray<WorldChange>) {
	for (let change of changes) applyChange(view, change);
	if (changes.length > 0) view.revision++;
}

/** Copies one change into the mirror, replacing whatever it held for the same thing. */
function applyChange(view: WorldView, change: WorldChange) {
	switch (change.type) {
		case "time":
			view.time = change.time;
			return;
		case "building":
			view.buildings.set(change.building.id, change.building);
			return;
		case "building-removed":
			view.buildings.delete(change.id);
			return;
		case "tiles": {
			let layer = view.layers[change.layer];
			for (let tile of change.tiles) layer.set(tile, tile.value);
			if (GROUND_LAYERS.has(change.layer)) view.terrainRevision++;
			if (change.layer === "territory") view.limitsRevision++;
			return;
		}
		case "stats":
			view.stats = change.stats;
			return;
		case "account":
			view.accounts[change.account.id] = change.account;
			return;
		case "government":
			view.governments[change.government.id] = change.government;
			return;
		case "ledger":
			view.ledger = change.ledger;
			return;
		case "history":
			view.history.push(change.record);
			if (view.history.length > view.historyMonths) view.history.shift();
			return;
		case "weather":
			view.weather = change.weather;
			return;
		case "loan":
			view.debt.loans[change.loan.id] = change.loan;
			return;
		case "debt-revenue":
			view.debt.revenue[change.government] = change.revenue;
			return;
		case "settings":
			view.settings = change.settings;
			return;
		case "provider":
			view.providers[change.provider.id] = change.provider;
			return;
		case "road-segment":
			view.roads.segments[change.segment.id] = change.segment;
			view.roadsVersion++;
			return;
		case "road-segment-removed":
			delete view.roads.segments[change.id];
			view.roadsVersion++;
			return;
		case "road-node":
			view.roads.nodes[change.node.id] = change.node;
			view.roadsVersion++;
			return;
		case "road-node-removed":
			delete view.roads.nodes[change.id];
			view.roadsVersion++;
			return;
		case "transit-line":
			view.busLines[change.line.id] = change.line;
			return;
		case "transit-line-removed":
			delete view.busLines[change.id];
			return;
		case "transit-corridor":
			view.busCorridor = change.corridor;
			return;
		case "utility-segment":
			view.utilities[change.network].segments[change.segment.id] = change.segment;
			return;
		case "utility-segment-removed":
			delete view.utilities[change.network].segments[change.id];
			return;
		case "utility-node":
			view.utilities[change.network].nodes[change.node.id] = change.node;
			return;
		case "utility-node-removed":
			delete view.utilities[change.network].nodes[change.id];
			return;
		case "groundwater":
			view.aquifers = change.aquifers;
			view.river = change.river;
			return;
		case "agreement":
			view.agreements[change.agreement.id] = change.agreement;
			return;
		case "decision":
			view.decisions = [...view.decisions, change.decision].slice(-DECISIONS_KEPT);
			return;
		case "parcel":
			view.parcels[change.parcel.id] = change.parcel;
			return;
		case "provider-removed":
			delete view.providers[change.id];
			return;
		case "loan-repaid":
			delete view.debt.loans[change.id];
			return;
		case "diagnostics":
			view.diagnostics = { ...view.diagnostics, [change.key]: change.value };
			return;
		case "bill":
			view.bills[change.bill.id] = change.bill;
			return;
		case "bill-removed":
			delete view.bills[change.id];
			return;
		case "chamber":
			view.chambers[change.chamber.id] = change.chamber;
			return;
		case "opinion":
			view.opinion[change.government] = change.opinion;
			return;
		case "neighbourhood":
			view.neighbourhoods[change.neighbourhood.id] = change.neighbourhood;
			return;
		case "neighbourhood-labels":
			view.neighbourhoodLabels = change.labels;
			return;
		case "block-green":
			view.blockGreen = change.tiles;
			return;
		case "river-dredging":
			view.riverDredging = change.dredges;
	}
}

/** The road segment running over `tile`, or undefined off the road graph and on junctions. */
export function segmentAt(view: WorldView, tile: Point): RoadSegment | undefined {
	return Object.values(view.roads.segments).find((segment) =>
		segmentTiles(view.roads, segment).some((point) => point.x === tile.x && point.y === tile.y),
	);
}

/** The lot covering `tile`, or undefined on land never parcelled out. */
export function parcelAt(view: WorldView, tile: Point): Parcel | undefined {
	return Object.values(view.parcels).find((parcel) => rectContains(parcel, tile));
}

/** The building standing on `tile`, if any, by scanning footprints. */
export function buildingAt(view: WorldView, tile: Point): Building | undefined {
	for (let building of view.buildings.values()) {
		if (rectContains(building, tile)) return building;
	}
	return undefined;
}

/** The player treasury's balance in currency units, ready to show; the engine books centavos. */
export function treasuryBalance(view: WorldView): number {
	return toUnits(view.accounts[view.treasury]?.balance ?? 0);
}

/**
 * The treasury's net over the last complete month in currency units: everything booked in,
 * minus everything out.
 */
export function lastMonthNet(view: WorldView): number {
	let entries = view.ledger.previous[view.treasury] ?? {};
	return toUnits(Object.values(entries).reduce((sum, amount) => sum + amount, 0));
}

/**
 * The middle of the box around the buildings on the city's own land, so a pump out on the
 * river leaves the town centred; before any stands, the middle of that land, or in an open
 * world a third of the way across the map.
 */
export function cityCenter(view: WorldView): Point {
	let territory = view.layers.territory;
	let limited = view.limits !== null && territory !== undefined;
	let buildings = [...view.buildings.values()].filter(
		(building) => !limited || territory.get(building) === 0,
	);
	if (buildings.length === 0) {
		return limitsCenter(view) ?? { x: view.width * 0.3, y: view.height / 2 };
	}
	let left = Math.min(...buildings.map((building) => building.x));
	let top = Math.min(...buildings.map((building) => building.y));
	let right = Math.max(...buildings.map((building) => building.x + building.width));
	let bottom = Math.max(...buildings.map((building) => building.y + building.height));
	return { x: (left + right) / 2, y: (top + bottom) / 2 };
}

/** The middle of the land the city holds, in a world with limits; null in an open world. */
function limitsCenter(view: WorldView): Point | null {
	let territory = view.layers.territory;
	if (view.limits === null || territory === undefined) return null;
	let left = view.width;
	let top = view.height;
	let right = 0;
	let bottom = 0;
	for (let y = 0; y < view.height; y++) {
		for (let x = 0; x < view.width; x++) {
			if (territory.get({ x, y }) !== 0) continue;
			left = Math.min(left, x);
			top = Math.min(top, y);
			right = Math.max(right, x + 1);
			bottom = Math.max(bottom, y + 1);
		}
	}
	return right === 0 ? null : { x: (left + right) / 2, y: (top + bottom) / 2 };
}
