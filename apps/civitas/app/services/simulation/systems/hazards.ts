/**
 * The hazards system: as each month begins it draws the month's storms and surges from the
 * scenario's hazard table on its own stream, floods the low ground each one reaches, and asks the
 * condition owner to damage every building and road segment under water by the depth it stood in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DrainageReader } from "../basins";
import type { FloodedTile, FloodRecord, GroundTile } from "../flood";
import type { Point } from "../geometry";
import type { DrawnHazard, HazardKind, HazardProfile } from "../hazards";
import type { System, SystemContext } from "../system";
import type { World } from "../world";

import { basinsOf, buildDrainage, pointOf, spillOf } from "../basins";
import { DAY, MONTH, toCalendar, YEAR } from "../calendar";
import { elevationAt, isSea, isWater } from "../elevation";
import { byHeight, FLOOD_HISTORY_YEARS, pondSorted, spreadSurge } from "../flood";
import { BUENOS_AIRES_HAZARDS, drawMonthHazards } from "../hazards";
import { FULL_CONDITION } from "../reliability";

/** Share of the rain on paved or built ground that runs off. */
export const SEALED_RUNOFF = 0.9;

/** Share of the rain on open ground that runs off rather than soaking in. */
export const OPEN_RUNOFF = 0.3;

/** Rain in mm an hour that street gutters and ditches carry away before water ponds. */
export const STREET_DRAINAGE = 25;

/** Condition, in thousandths, an asset loses for each metre of water it stands in. */
export const DAMAGE_PER_METRE = 250;

/** Days a building stays out of service for each metre of water it stood in. */
export const DOWNTIME_DAYS_PER_METRE = 7;

/** How many times as often hazards strike under the Frequent setting. */
export const FREQUENT_HAZARD_SCALE = 3;

/** Millimetres in a metre, for turning rain depths into volumes. */
const MM_PER_METRE = 1_000;

/**
 * Runs daily in `settle`: it returns flooded buildings to service once their water has gone, and
 * on a month's first day draws the month's hazards. With hazards off it draws nothing; otherwise
 * it draws every hazard kind of the table, so the stream stays put whichever kinds it acts on.
 */
export const hazards: System = {
	name: "hazards",
	interval: DAY,
	owns: ["buildings.*.flooded", "floods"],
	phases: {
		settle(context) {
			let { world } = context;
			let { settings } = world.data.config;
			drainBuildings(world);
			if (world.data.time % MONTH !== 0) return;
			forgetOldFloods(world);
			if (settings.hazards === "off") return;
			let scale = settings.hazardFrequency === "frequent" ? FREQUENT_HAZARD_SCALE : 1;
			let month = toCalendar(world.data.time).month - 1;
			let drawn = drawMonthHazards(
				scaledProfiles(BUENOS_AIRES_HAZARDS, scale),
				month,
				world.random("hazards"),
				MONTH,
			);
			for (let hazard of drawn) {
				let flooded = floodOf(world, hazard);
				recordFlood(world, hazard, flooded);
				damageFlooded(context, hazard.kind, flooded);
			}
		},
	},
};

/** The profiles with every month's frequency multiplied by `scale`. */
function scaledProfiles(profiles: ReadonlyArray<HazardProfile>, scale: number): HazardProfile[] {
	return profiles.map((profile) => ({
		...profile,
		frequency: profile.frequency.map((rate) => rate * scale),
	}));
}

/** The tiles a hazard floods: a storm ponds over the land pits, a surge spreads from the sea. */
export function floodOf(world: World, hazard: DrawnHazard): FloodedTile[] {
	if (hazard.kind === "storm") return stormFlood(world, hazard.magnitude, hazard.duration);
	if (hazard.kind === "surge") {
		return spreadSurge(
			{ ...readerOf(world), isSea: (point) => isSea(world, point) },
			hazard.magnitude,
		);
	}
	return [];
}

/**
 * A storm of `intensity` mm an hour for `hours`: each land pit collects the runoff of its basin,
 * paved and built ground shedding more than open ground, less what the streets carry away, and
 * ponds the rest from its lowest tiles up to where it would spill.
 */
export function stormFlood(world: World, intensity: number, hours: number): FloodedTile[] {
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let rain = (intensity * hours) / MM_PER_METRE;
	let drained = (STREET_DRAINAGE * hours) / MM_PER_METRE;
	let sealed = sealedTiles(world);
	let width = world.data.config.width;
	let runoffOf = (tiles: ReadonlyArray<Point>) => {
		let runoff = 0;
		for (let point of tiles) {
			let share = sealed[point.y * width + point.x] === 1 ? SEALED_RUNOFF : OPEN_RUNOFF;
			runoff += Math.max(0, rain * share - drained) * tileArea;
		}
		return runoff;
	};
	return pondPits(pitsOf(world), runoffOf, (point) => elevationAt(world, point), tileArea);
}

/**
 * Ponds each pit's own runoff plus what the pits above it spilled, highest pour point first, so a
 * full hollow overflows into the one downhill. Water spilled toward a basin that drains to the
 * river or sea leaves the map.
 *
 * @returns Every flooded tile with its depth, north to south, west to east.
 */
export function pondPits(
	pits: ReadonlyArray<Pit>,
	runoffOf: (tiles: ReadonlyArray<Point>) => number,
	elevation: (point: Point) => number,
	tileArea: number,
): FloodedTile[] {
	let flooded: FloodedTile[] = [];
	let byOutlet = new Map(pits.map((pit) => [pit.outlet, pit]));
	let inflow = new Map<number, number>();
	for (let pit of spillOrder(pits)) {
		let { outlet, tiles, spill, into } = pit;
		let runoff = (inflow.get(outlet) ?? 0) + runoffOf(tiles);
		let pond = pondSorted(groundOf(pit, elevation), runoff, tileArea, spill);
		flooded.push(...pond.tiles);
		if (pond.spilled > 0 && into !== null && byOutlet.has(into)) {
			inflow.set(into, (inflow.get(into) ?? 0) + pond.spilled);
		}
	}
	return flooded.sort((a, b) => a.y - b.y || a.x - b.x);
}

/**
 * Damages every building and road segment on a flooded tile by the deepest water it stood in,
 * one request per asset, buildings then segments, each in id order so the run replays exactly.
 */
export function damageFlooded(
	context: SystemContext,
	kind: HazardKind,
	flooded: ReadonlyArray<FloodedTile>,
) {
	if (flooded.length === 0) return;
	let { world } = context;
	let cause = kind === "surge" ? ("surge" as const) : ("flood" as const);
	let depths = new Map(flooded.map((tile) => [`${tile.x},${tile.y}`, tile.depth]));
	let buildings = new Map<string, number>();
	for (let tile of flooded) {
		let building = world.buildingAt(tile);
		if (building !== undefined) deepest(buildings, building.id, tile.depth);
	}
	let segments = new Map<string, number>();
	for (let segment of Object.values(world.data.roads.segments)) {
		for (let point of segment.via) {
			let depth = depths.get(`${point.x},${point.y}`);
			if (depth !== undefined) deepest(segments, segment.id, depth);
		}
	}
	for (let [id, depth] of [...buildings].sort(byId)) {
		closeFlooded(world, id, depth);
		context.request("condition", {
			kind: "damage",
			asset: { type: "building", id },
			amount: damageFor(depth),
			cause,
		});
	}
	for (let [id, depth] of [...segments].sort(byId)) {
		context.request("condition", {
			kind: "damage",
			asset: { type: "road-segment", id },
			amount: damageFor(depth),
			cause,
		});
	}
}

/**
 * Takes a flooded building out of service for days in proportion to the water's depth, at least
 * one, keeping the later end when it is already out.
 */
function closeFlooded(world: World, id: string, depth: number) {
	let building = world.data.buildings[id];
	if (building === undefined) return;
	let days = Math.max(1, Math.ceil(depth * DOWNTIME_DAYS_PER_METRE));
	let until = world.data.time + days * DAY;
	if (building.flooded !== undefined && building.flooded.until >= until) return;
	building.flooded = { until };
	world.touchBuilding(building);
}

/** Returns to service every building whose floodwater has gone by now. */
function drainBuildings(world: World) {
	for (let building of world.buildings()) {
		if (building.flooded === undefined || building.flooded.until > world.data.time) continue;
		delete building.flooded;
		world.touchBuilding(building);
	}
}

/** Condition lost to `depth` metres of water, never more than a full condition. */
export function damageFor(depth: number): number {
	return Math.min(FULL_CONDITION, Math.round(depth * DAMAGE_PER_METRE));
}

/** Keeps the greater of the recorded and the new depth for `id`. */
function deepest(depths: Map<string, number>, id: string, depth: number) {
	depths.set(id, Math.max(depths.get(id) ?? 0, depth));
}

/** Orders map entries by their key, which is unique within a map. */
function byId(a: [string, number], b: [string, number]): number {
	return a[0] < b[0] ? -1 : 1;
}

/** Each pit's tiles from the lowest up, read once per pit, which lives as long as its ground. */
const GROUND = new WeakMap<Pit, GroundTile[]>();

/** The pit's tiles in the order water fills them. */
function groundOf(pit: Pit, elevation: (point: Point) => number): GroundTile[] {
	let ground = GROUND.get(pit);
	if (ground !== undefined) return ground;
	ground = byHeight(pit.tiles, elevation);
	GROUND.set(pit, ground);
	return ground;
}

/**
 * The tiles where rain runs off a road or a building rather than soaking in, by tile index,
 * marked from the roads and the buildings' footprints so a storm costs what is built.
 */
function sealedTiles(world: World): Uint8Array {
	let { width, height } = world.data.config;
	let sealed = new Uint8Array(width * height);
	let transport = world.layers.transport;
	if (transport.fill === 0) {
		transport.eachNonFill((x, y) => {
			sealed[y * width + x] = 1;
		});
	} else {
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				if (transport.get({ x, y }) !== 0) sealed[y * width + x] = 1;
			}
		}
	}
	for (let building of world.buildings()) {
		let right = Math.min(width, building.x + building.width);
		let bottom = Math.min(height, building.y + building.height);
		for (let y = Math.max(0, building.y); y < bottom; y++) {
			for (let x = Math.max(0, building.x); x < right; x++) sealed[y * width + x] = 1;
		}
	}
	return sealed;
}

/** What drainage and surges read of the live world. */
/** A basin that holds water: its tiles, the height it spills at and the basin it spills into. */
export interface Pit {
	outlet: number;
	tiles: Point[];
	spill: number;
	into: number | null;
}

/**
 * Pits in an order where every pit comes after each pit that spills into it, ties going to the
 * highest pour point and then the lowest outlet; pits spilling into each other at one height
 * keep that order between them.
 */
function spillOrder(pits: ReadonlyArray<Pit>): Pit[] {
	let feeders = new Map<number, number>();
	let outlets = new Set(pits.map((pit) => pit.outlet));
	for (let pit of pits) {
		if (pit.into !== null && outlets.has(pit.into)) {
			feeders.set(pit.into, (feeders.get(pit.into) ?? 0) + 1);
		}
	}
	let waiting = [...pits].sort(highestSpillFirst);
	let ordered: Pit[] = [];
	while (waiting.length > 0) {
		let index = waiting.findIndex((pit) => (feeders.get(pit.outlet) ?? 0) === 0);
		let [next] = waiting.splice(Math.max(0, index), 1);
		if (next === undefined) break;
		ordered.push(next);
		if (next.into !== null) feeders.set(next.into, (feeders.get(next.into) ?? 1) - 1);
	}
	return ordered;
}

/** Highest pour point first, then lowest outlet. */
function highestSpillFirst(a: Pit, b: Pit): number {
	if (a.spill !== b.spill) return a.spill > b.spill ? -1 : 1;
	return a.outlet - b.outlet;
}

/**
 * Keeps a record of a hazard that put water on land, with the buildings it reached and their
 * residents, and pushes it to the page.
 */
export function recordFlood(
	world: World,
	hazard: DrawnHazard,
	flooded: ReadonlyArray<FloodedTile>,
) {
	if (flooded.length === 0 || (hazard.kind !== "storm" && hazard.kind !== "surge")) return;
	let depths = new Map<string, number>();
	for (let tile of flooded) {
		let building = world.buildingAt(tile);
		if (building !== undefined) deepest(depths, building.id, tile.depth);
	}
	let buildings = [...depths].sort(byId).map(([id, depth]) => ({ id, depth }));
	let record: FloodRecord = {
		kind: hazard.kind,
		start: world.data.time + hazard.start,
		magnitude: hazard.magnitude,
		tiles: flooded.length,
		deepest: Math.max(...flooded.map((tile) => tile.depth)),
		buildings,
		displaced: buildings.reduce(
			(sum, { id }) => sum + (world.data.buildings[id]?.residents ?? 0),
			0,
		),
	};
	world.data.floods.push(record);
	world.changes.push({ type: "flood", record: structuredClone(record) });
}

/** Drops floods older than the history a world keeps. */
function forgetOldFloods(world: World) {
	let since = world.data.time - FLOOD_HISTORY_YEARS * YEAR;
	if (world.data.floods.every((record) => record.start >= since)) return;
	world.data.floods = world.data.floods.filter((record) => record.start >= since);
}

/**
 * Traces a restored world's pit basins and sorts their ground, so loading pays for it once and
 * the first storm after a load costs what any other does. A world without hazards skips it.
 */
export function warmHazards(world: World) {
	if (world.data.config.settings.hazards === "off") return;
	let elevation = (point: Point) => elevationAt(world, point);
	for (let pit of pitsOf(world)) groundOf(pit, elevation);
}

/** Each world's pit basins, with the ground revision they were traced at. */
const PITS = new WeakMap<World, { ground: number; pits: Pit[] }>();

/**
 * The basins rain can pond in, traced once per change to the ground, so a month's storms cost
 * the basins' tiles rather than a drainage pass over the whole map.
 */
function pitsOf(world: World): Pit[] {
	let cached = PITS.get(world);
	if (cached?.ground === world.groundRevision) return cached.pits;
	let reader = readerOf(world);
	let drainage = buildDrainage(reader);
	let pits = basinsOf(drainage, reader)
		.filter((basin) => basin.pit)
		.map((basin) => {
			let spill = spillOf(basin, drainage, reader);
			return {
				outlet: basin.outlet,
				tiles: basin.tiles.map((index) => pointOf(drainage, index)),
				spill: spill.height,
				into: spill.into,
			};
		});
	let ordered = spillOrder(pits);
	PITS.set(world, { ground: world.groundRevision, pits: ordered });
	return ordered;
}

function readerOf(world: World): DrainageReader {
	return {
		width: world.data.config.width,
		height: world.data.config.height,
		elevation: (point) => elevationAt(world, point),
		isWater: (point) => isWater(world, point),
	};
}
