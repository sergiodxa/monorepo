/**
 * Groundwater and rivers as lumped stocks. An aquifer is one bucket under its extent: rain that
 * soaks in, leaking mains and septic returns fill it; wells, leakage downward and outflow to the
 * river or estuary drain it; its water table follows its storage. Pure functions over plain data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Rect } from "./geometry";

/** An aquifer body under the map, as the save holds it. */
export interface Aquifer {
	id: string;
	name: string;
	/** `unconfined` meets the ground and takes rain directly; `confined` lies under a cap. */
	kind: "unconfined" | "confined";
	/** Tiles it underlies. */
	extent: Rect[];
	/** Height of its base, metres above sea level. */
	base: number;
	/** Height of its top, metres above sea level: the ground's average when unconfined. */
	top: number;
	/** Share of its volume that drains as water when the water table falls. */
	specificYield: number;
	/** Stored water, m³. */
	storage: number;
	/** Nitrate dissolved in the stored water, kg. */
	nitrate: number;
	/** The aquifer below it and the leakage conductance between them, m³ a day per metre of head. */
	leaksTo?: { aquifer: string; conductance: number };
	/** Water entering from beyond the map, m³ a day. */
	boundaryInflow: number;
	/**
	 * The aquifer beyond the map's edges: its head, metres above sea level, and the conductance,
	 * m³ a day per metre, at which it flows in as pumping draws the head under the map below it.
	 */
	regional?: { head: number; conductance: number };
	/** Head of the water body it drains to, metres above sea level, and the outflow conductance. */
	drainsTo: { level: number; conductance: number };
	/** How much a well yields across the map and how far each place lies from the sea. */
	yields?: GroundwaterMap;
	/** kg of nitrate a day reaching it last month from cesspits and from dumps, through the ground above. */
	nitrateSources?: NitrateSources;
	/** How fast its head is falling, metres a year, smoothed over about half a year; rising is negative. */
	fallRate?: number;
}

/** kg of nitrate a day by where it comes from. */
export interface NitrateSources {
	cesspits: number;
	dumps: number;
}

/**
 * A coarse grid over the map, `cell` tiles a side, row by row: the share of its capacity a well
 * yields in each cell, and the metres from its centre to the sea.
 */
export interface GroundwaterMap {
	cell: number;
	columns: number;
	rows: number;
	yields: number[];
	coast: number[];
}

/** What enters and leaves one aquifer over a period, each in m³ a day. */
export interface AquiferFlows {
	/** Rain that soaks through permeable ground into it. */
	rainRecharge: number;
	/** Water lost from mains and returned by on-site sanitation into it. */
	urbanRecharge: number;
	/** Water wells take from it. */
	abstraction: number;
	/** Water leaking in from the aquifer above. */
	leakageIn: number;
}

/** One aquifer's balance over a period, in m³ for the whole period. */
export interface AquiferBalance {
	storage: number;
	recharge: number;
	inflow: number;
	abstraction: number;
	leakageOut: number;
	outflow: number;
}

/** Share of rain that soaks into permeable loess on the Buenos Aires plateau. */
export const LOESS_INFILTRATION = 0.12;

/** Share of water delivered through mains that leaks back into the ground. */
export const MAINS_LEAKAGE_SHARE = 0.25;

/** Density of water times gravity, kN/m³, for the energy of lifting it. */
export const WATER_UNIT_WEIGHT = 9.81;

/** Kilojoules in a kilowatt-hour. */
export const KJ_PER_KWH = 3600;

/** Share of a pump's electricity that becomes lift: motor and pump losses take the rest. */
export const PUMP_EFFICIENCY = 0.6;

/** Grams in a kilogram, for a concentration in g/m³ (mg/L). */
export const GRAMS_PER_KG = 1000;

/** Millimetres in a metre, for turning rainfall into a depth of water. */
export const MM_PER_METRE = 1000;

/** Total area of an aquifer's extent, in tiles. */
export function extentTiles(aquifer: Aquifer): number {
	let tiles = 0;
	for (let rect of aquifer.extent) tiles += rect.width * rect.height;
	return tiles;
}

/**
 * The water table's height in metres above sea level: the base plus the stored water spread
 * over the area at the specific yield. A confined aquifer's head may stand above its top, which
 * is the pressure a well taps.
 */
export function headOf(aquifer: Aquifer, tileArea: number): number {
	let area = extentTiles(aquifer) * tileArea;
	if (area <= 0 || aquifer.specificYield <= 0) return aquifer.base;
	return aquifer.base + aquifer.storage / (area * aquifer.specificYield);
}

/** Storage at which the aquifer's head stands at `head`, the inverse of `headOf`. */
export function storageAtHead(aquifer: Aquifer, head: number, tileArea: number): number {
	let area = extentTiles(aquifer) * tileArea;
	return Math.max(0, (head - aquifer.base) * area * aquifer.specificYield);
}

/** Metres from the ground down to the water table, 0 where the water table reaches the ground. */
export function depthToWater(groundElevation: number, head: number): number {
	return Math.max(0, groundElevation - head);
}

/**
 * Rain that soaks into an aquifer in a period: rainfall over its permeable tiles times the
 * ground's infiltration share. Sealed tiles under buildings and roads take none.
 */
export function rainRecharge(
	rainfallMm: number,
	permeableTiles: number,
	tileArea: number,
	infiltration: number,
): number {
	return (rainfallMm / MM_PER_METRE) * permeableTiles * tileArea * infiltration;
}

/** Nitrate concentration of the stored water, in mg/L (g/m³). */
export function nitrateConcentration(aquifer: Aquifer): number {
	return aquifer.storage > 0 ? (aquifer.nitrate * GRAMS_PER_KG) / aquifer.storage : 0;
}

/**
 * Electricity a pump needs to lift one cubic metre through `lift` metres, kWh: the potential
 * energy of the water over the pump's efficiency.
 */
export function liftEnergy(lift: number): number {
	return (WATER_UNIT_WEIGHT * Math.max(0, lift)) / KJ_PER_KWH / PUMP_EFFICIENCY;
}

/**
 * m³ a day the aquifer beyond the map's edges sends in while the head under the map stands below
 * its own; none in an aquifer without one, as saves from before it was modelled hold.
 */
export function regionalInflow(aquifer: Aquifer, head: number): number {
	if (aquifer.regional === undefined) return 0;
	return Math.max(0, aquifer.regional.conductance * (aquifer.regional.head - head));
}

/**
 * Advances one aquifer by `days`. Leakage and outflow follow the head at the start of the
 * period; storage never falls below zero, and when demand would empty it, abstraction is cut
 * first so the balance stays exact. The nitrate stock leaves with leakage and outflow in
 * proportion to the water; it takes `nitrateIn` kg from above, and water from beyond the map
 * arrives at the natural concentration.
 */
export function stepAquifer(
	aquifer: Aquifer,
	flows: AquiferFlows,
	days: number,
	tileArea: number,
	lowerHead: number | undefined,
	nitrateIn: number,
): { aquifer: Aquifer; balance: AquiferBalance } {
	let head = headOf(aquifer, tileArea);
	let leakageOut =
		aquifer.leaksTo !== undefined && lowerHead !== undefined
			? Math.max(0, aquifer.leaksTo.conductance * (head - lowerHead)) * days
			: 0;
	let outflow = Math.max(0, aquifer.drainsTo.conductance * (head - aquifer.drainsTo.level)) * days;
	let recharge = (flows.rainRecharge + flows.urbanRecharge) * days;
	let regional = regionalInflow(aquifer, head) * days;
	let inflow = (aquifer.boundaryInflow + flows.leakageIn) * days + regional;
	let available = aquifer.storage + recharge + inflow;
	let drains = Math.min(available, leakageOut + outflow);
	let drainShare = leakageOut + outflow > 0 ? drains / (leakageOut + outflow) : 0;
	leakageOut *= drainShare;
	outflow *= drainShare;
	let abstraction = Math.min(available - drains, flows.abstraction * days);
	let storage = available - drains - abstraction;
	let leaving = leakageOut + outflow + abstraction;
	let entering = nitrateIn + (aquifer.boundaryInflow * days + regional) * NATURAL_NITRATE;
	let concentration = available > 0 ? (aquifer.nitrate + entering) / available : 0;
	let nitrate = Math.max(0, aquifer.nitrate + entering - concentration * leaving);
	return {
		aquifer: { ...aquifer, storage, nitrate },
		balance: { storage, recharge, inflow, abstraction, leakageOut, outflow },
	};
}

/**
 * A river's flow over a month, m³ a day: the catchment beyond the map sheds a share of its rain,
 * plus a base flow that springs keep up in dry months.
 */
export function riverFlow(
	rainfallMm: number,
	days: number,
	catchmentArea: number,
	runoffShare: number,
	baseFlow: number,
): number {
	let runoff = (rainfallMm / MM_PER_METRE) * catchmentArea * runoffShare;
	return baseFlow + (days > 0 ? runoff / days : 0);
}

/** Water intakes may take from a river this month: its flow times the abstraction share. */
export function riverAllowance(flow: number, abstractionShare: number): number {
	return flow * abstractionShare;
}

/** The share of its driest month's normal rain a dry month brings, for a river's firm yield. */
export const DRY_MONTH_RAIN_SHARE = 0.5;

/**
 * What intakes can count on taking from the river in a dry month, m³ a day: its allowance with
 * half the driest normal month's rain. Developers plan on this, so a city grown on wet months'
 * water is not left short every dry season.
 */
export function firmRiverAllowance(
	catchment: RiverCatchment,
	normals: ReadonlyArray<{ rainfall: number }>,
	days: number,
): number {
	let driest = Math.min(...normals.map((normal) => normal.rainfall));
	return riverMonth(catchment, driest * DRY_MONTH_RAIN_SHARE, days).allowance;
}

/** The river feeding the default map from beyond its south edge. */
export interface RiverCatchment {
	/** Catchment area beyond the map, m². */
	area: number;
	/** Share of rainfall on it that reaches the river. */
	runoffShare: number;
	/** Flow springs keep up whatever the rain, m³ a day. */
	baseFlow: number;
	/** Share of a month's flow intakes may take, the scenario's environmental-flow default. */
	abstractionShare: number;
}

/** The generated river's catchment: 30 km² shedding 15% of its rain over a 3,000 m³ base flow. */
export const BUENOS_AIRES_RIVER: RiverCatchment = {
	area: 30_000_000,
	runoffShare: 0.15,
	baseFlow: 3000,
	abstractionShare: 0.3,
};

/**
 * One aquifer's scenario data in per-tile terms, so the same body fits any map size: conductances
 * and inflow scale with the tiles it underlies.
 */
export interface AquiferProfile {
	id: string;
	name: string;
	kind: Aquifer["kind"];
	base: number;
	top: number;
	specificYield: number;
	/** The head it starts at, metres above sea level. */
	initialHead: number;
	/** Leakage into the named aquifer below, m³ a day per metre of head per tile. */
	leaksTo?: { aquifer: string; conductancePerTile: number };
	/** Inflow from beyond the map, m³ a day per tile. */
	boundaryInflowPerTile: number;
	/** Outflow to the river or estuary at `level`, m³ a day per metre of head per tile. */
	drainsTo: { level: number; conductancePerTile: number };
	/**
	 * The aquifer's extent beyond the map: its transmissivity, m² a day, and the metres from the
	 * map's edge to where its head holds, which set how fast it refills a drawn-down map.
	 */
	regional?: { transmissivity: number; distance: number };
}

/** Natural nitrate in Buenos Aires groundwater before cesspits, kg per m³ (10 mg/L). */
export const NATURAL_NITRATE = 0.01;

/**
 * Buenos Aires' two aquifers. The unconfined Pampeano lies in the loess with its water table
 * about 8 m below the 25 m plateau and leaks into the Puelche, confined sands of good water that
 * reach far past the map and refill a drawn-down head at a transmissivity of 500 m² a day.
 */
export const BUENOS_AIRES_AQUIFERS: ReadonlyArray<AquiferProfile> = [
	{
		id: "aq-pampeano",
		name: "Pampeano",
		kind: "unconfined",
		base: -15,
		top: 25,
		specificYield: 0.07,
		initialHead: 17,
		leaksTo: { aquifer: "aq-puelche", conductancePerTile: 0.0025 },
		boundaryInflowPerTile: 0.02,
		drainsTo: { level: 1, conductancePerTile: 0.003 },
	},
	{
		id: "aq-puelche",
		name: "Puelche",
		kind: "confined",
		base: -55,
		top: -30,
		specificYield: 0.15,
		initialHead: 12,
		boundaryInflowPerTile: 0.01,
		drainsTo: { level: 1, conductancePerTile: 0.002 },
		regional: { transmissivity: 500, distance: 5_000 },
	},
];

/**
 * The aquifers a profile list places under a map of `width` × `height` tiles, each covering the
 * whole map, full at its initial head and holding natural nitrate.
 */
export function aquifersFor(
	profiles: ReadonlyArray<AquiferProfile>,
	width: number,
	height: number,
	tileArea: number,
): Aquifer[] {
	let tiles = width * height;
	return profiles.map((profile) => {
		let aquifer: Aquifer = {
			id: profile.id,
			name: profile.name,
			kind: profile.kind,
			extent: [{ x: 0, y: 0, width, height }],
			base: profile.base,
			top: profile.top,
			specificYield: profile.specificYield,
			storage: 0,
			nitrate: 0,
			boundaryInflow: profile.boundaryInflowPerTile * tiles,
			drainsTo: {
				level: profile.drainsTo.level,
				conductance: profile.drainsTo.conductancePerTile * tiles,
			},
		};
		if (profile.leaksTo !== undefined) {
			aquifer.leaksTo = {
				aquifer: profile.leaksTo.aquifer,
				conductance: profile.leaksTo.conductancePerTile * tiles,
			};
		}
		if (profile.regional !== undefined) {
			let perimeter = 2 * (width + height) * Math.sqrt(tileArea);
			aquifer.regional = {
				head: profile.initialHead,
				conductance: (profile.regional.transmissivity * perimeter) / profile.regional.distance,
			};
		}
		aquifer.storage = storageAtHead(aquifer, profile.initialHead, tileArea);
		aquifer.nitrate = aquifer.storage * NATURAL_NITRATE;
		return aquifer;
	});
}

/** This month's river at the map: its flow and what intakes may take of it, m³ a day. */
export interface RiverMonth {
	flow: number;
	allowance: number;
}

/** Metres above an aquifer's base at which its wells are screened. */
export const WELL_SCREEN_ABOVE_BASE = 5;

/** Metres of water above the screen at which a well still yields its full capacity. */
export const WELL_FULL_YIELD_DEPTH = 10;

/**
 * The share of its capacity a well in `aquifer` yields: all of it while the head stands well
 * above the screen, falling to none as the head drops to it, so a drawn-down aquifer runs dry.
 */
export function wellYieldShare(aquifer: Aquifer, tileArea: number): number {
	return yieldShareAtHead(aquifer, headOf(aquifer, tileArea));
}

/** The share of its capacity a well in `aquifer` yields where the water stands at `head`. */
export function yieldShareAtHead(aquifer: Aquifer, head: number): number {
	return Math.min(1, Math.max(0, (head - fullYieldHead(aquifer)) / WELL_FULL_YIELD_DEPTH + 1));
}

/** The lowest head at which a well in `aquifer` still yields its whole capacity. */
export function fullYieldHead(aquifer: Aquifer): number {
	return aquifer.base + WELL_SCREEN_ABOVE_BASE + WELL_FULL_YIELD_DEPTH;
}

/**
 * The head `aquifer` rests at before anyone pumps: the region's around it, else its profile's
 * starting head, else where it stands now.
 */
export function naturalHead(aquifer: Aquifer, tileArea: number): number {
	if (aquifer.regional !== undefined) return aquifer.regional.head;
	let profile = BUENOS_AIRES_AQUIFERS.find((candidate) => candidate.id === aquifer.id);
	return profile?.initialHead ?? headOf(aquifer, tileArea);
}

/** Weight a month's fall carries in `Aquifer.fallRate`, so the rate follows about half a year. */
const FALL_RATE_WEIGHT = 0.15;

/** `aquifer` with its fall rate moved towards a fall from `before` to `after` over `days`. */
export function withFallRate(
	aquifer: Aquifer,
	before: number,
	after: number,
	days: number,
): Aquifer {
	let yearly = ((before - after) * 365) / days;
	let previous = aquifer.fallRate ?? yearly;
	return { ...aquifer, fallRate: previous + (yearly - previous) * FALL_RATE_WEIGHT };
}

/** The river after a month with `rainfallMm` of rain over its catchment. */
export function riverMonth(
	catchment: RiverCatchment,
	rainfallMm: number,
	days: number,
): RiverMonth {
	let flow = riverFlow(rainfallMm, days, catchment.area, catchment.runoffShare, catchment.baseFlow);
	return { flow, allowance: riverAllowance(flow, catchment.abstractionShare) };
}

/** The aquifer wells draw from: the deepest under the map, the last listed. */
export function wellAquifer(aquifers: ReadonlyArray<Aquifer>): Aquifer | undefined {
	return aquifers.at(-1);
}
