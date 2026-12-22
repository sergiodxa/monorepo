/**
 * Neighbourhoods: water and main roads divide the land into areas, and each area where people
 * live or work carries a saved, invented name pinned to an anchor tile. Membership is derived from
 * the anchors, so a name stays where players learned it while blocks and streets fill in around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { NeighbourhoodFeature } from "./neighbourhood-names";
import type { Roads } from "./road-graph";
import type { Building } from "./types";
import type { World } from "./world";

import { ROAD, TERRAIN } from "./catalog";
import { compareIds } from "./graph";
import { drawNeighbourhoodName } from "./neighbourhood-names";

/** A named part of the city. */
export interface Neighbourhood {
	/** `nb-` and the founding count; records are never removed, so an id is never reused. */
	id: string;
	name: string;
	/** The tile the name is pinned to: the area holding it carries the name, and it never moves. */
	anchor: Point;
	/** What the area touched when it was named, which a place-led name refers to. */
	feature: NeighbourhoodFeature | null;
	/** Who chose the name; a player's name is never replaced. */
	namedBy: "city" | "player";
	/** The minute it was founded. */
	founded: number;
	/**
	 * The older neighbourhood whose area took this one in when the road or water between them
	 * went; cleared when they part again, and the name comes back.
	 */
	mergedInto?: string;
}

/** What happened to a neighbourhood, as the page announces it. */
export type NeighbourhoodEvent = "founded" | "merged" | "parted" | "renamed";

/** A live neighbourhood with who is in it this month and where its name is drawn. */
export interface NeighbourhoodSummary {
	neighbourhood: Neighbourhood;
	residents: number;
	workers: number;
	/** The centre of the building nearest the area's centre of buildings; null while empty. */
	label: Point | null;
}

/** Road classes that divide neighbourhoods; streets run inside them. */
const DIVIDING_ROADS: ReadonlySet<number> = new Set([
	ROAD.avenue,
	ROAD.arterial,
	ROAD.highway,
	ROAD.freeway,
]);

/** Road classes a place-led name can call a highway. */
const HIGHWAYS: ReadonlySet<number> = new Set([ROAD.highway, ROAD.freeway]);

/** Tiles along each side of the blocks an area too large to name whole is cut into. */
export const NEIGHBOURHOOD_BLOCK_TILES = 64;

/** An area of more tiles than this, about a kilometre across, is cut into blocks. */
export const MAX_AREA_TILES = 96 * 96;

/** An area of fewer tiles than this, a couple of blocks, joins the neighbour it touches most. */
export const MIN_AREA_TILES = 20 * 20;

/** Residents that found a neighbourhood in an unnamed area. */
export const NEIGHBOURHOOD_MIN_RESIDENTS = 100;

/** Workers that found a neighbourhood in an unnamed area with fewer residents. */
export const NEIGHBOURHOOD_MIN_WORKERS = 100;

/** Road tiles a small area looks across for the neighbour it joins. */
const MERGE_REACH = 3;

const LAND = 0;
const ROAD_BARRIER = 1;
const WATER = 2;

const TOUCHES_WATER = 1;
const TOUCHES_HIGHWAY = 2;

/** The land divided into areas, one label per tile; -1 on water. */
interface Areas {
	width: number;
	height: number;
	of: Int32Array;
	/** Per label, the features its land touches as bit flags. */
	features: Uint8Array;
}

/** The areas a world was last divided into, with the ground and main roads they came from. */
interface AreasCache {
	ground: number;
	roads: Roads;
	dividers: number;
	areas: Areas;
	owners: { count: number; byArea: Map<number, Neighbourhood> } | null;
}

const AREAS = new WeakMap<World, AreasCache>();

/**
 * The areas of the world's land, divided again only when water or a main road changed, so laying
 * streets and buildings costs nothing here.
 */
function areasOf(world: World): AreasCache {
	let cached = AREAS.get(world);
	let { roads } = world.data;
	if (cached !== undefined && cached.ground === world.groundRevision && cached.roads === roads) {
		return cached;
	}
	let dividers = dividerHash(world);
	if (
		cached !== undefined &&
		cached.ground === world.groundRevision &&
		cached.dividers === dividers
	) {
		cached.roads = roads;
		return cached;
	}
	let fresh: AreasCache = {
		ground: world.groundRevision,
		roads,
		dividers,
		areas: divide(world),
		owners: null,
	};
	AREAS.set(world, fresh);
	return fresh;
}

/** A hash of every dividing road tile, so a new street leaves the areas as they are. */
function dividerHash(world: World): number {
	let { transport } = world.layers;
	let hash = 0x811c9dc5;
	transport.eachNonFill((x, y, value) => {
		if (!DIVIDING_ROADS.has(value)) return;
		hash = Math.imul(hash ^ (y * transport.width + x), 0x01000193);
		hash = Math.imul(hash ^ value, 0x01000193);
	});
	return hash >>> 0;
}

/** What each tile is to the division: land, a dividing road, or water. */
function barriersOf(world: World): Uint8Array {
	let { terrain, transport } = world.layers;
	let kinds = new Uint8Array(terrain.width * terrain.height).fill(
		terrain.fill === TERRAIN.water ? WATER : LAND,
	);
	terrain.eachNonFill((x, y, value) => {
		kinds[y * terrain.width + x] = value === TERRAIN.water ? WATER : LAND;
	});
	transport.eachNonFill((x, y, value) => {
		let index = y * transport.width + x;
		if (DIVIDING_ROADS.has(value) && kinds[index] === LAND) kinds[index] = ROAD_BARRIER;
	});
	return kinds;
}

/**
 * Labels the land in row order: connected land between dividing roads and water, the largest
 * cut into blocks and the smallest joined to the neighbour they touch most across a road, and
 * each dividing road tile given to the area beside it.
 */
function divide(world: World): Areas {
	let { width, height } = world.data.config;
	let kinds = barriersOf(world);
	let components = connectedLand(kinds, width, height);
	let pieces = cutLarge(components, width, height);
	let joined = joinSmall(pieces, kinds, width, height);
	giveRoadsToAreas(joined, kinds, width, height);
	return { width, height, of: joined, features: featuresOf(joined, world, kinds) };
}

/**
 * Fills `into` with the neighbours of `index` north, west, east and south, -1 past the map's
 * edge, so a pass over every tile allocates nothing per step.
 */
function aroundOf(index: number, width: number, height: number, into: Int32Array) {
	let x = index % width;
	into[0] = index >= width ? index - width : -1;
	into[1] = x > 0 ? index - 1 : -1;
	into[2] = x < width - 1 ? index + 1 : -1;
	into[3] = index < (height - 1) * width ? index + width : -1;
}

/** Scratch space for `aroundOf`, one pass at a time. */
const AROUND = new Int32Array(4);

/** How many tiles carry each label from 0 up, for labels numbered densely from 0. */
function labelSizes(labels: Int32Array): Int32Array {
	let largest = -1;
	for (let index = 0; index < labels.length; index++)
		largest = Math.max(largest, labels[index] ?? -1);
	let sizes = new Int32Array(largest + 1);
	for (let index = 0; index < labels.length; index++) {
		let label = labels[index] ?? -1;
		if (label >= 0) sizes[label] = (sizes[label] ?? 0) + 1;
	}
	return sizes;
}

/** Labels of 4-connected land, numbered in row order of each component's first tile; -1 elsewhere. */
function connectedLand(kinds: Uint8Array, width: number, height: number): Int32Array {
	let label = new Int32Array(width * height).fill(-1);
	let queue = new Int32Array(width * height);
	let next = 0;
	for (let start = 0; start < label.length; start++) {
		if (kinds[start] !== LAND || label[start] !== -1) continue;
		label[start] = next;
		let head = 0;
		let tail = 0;
		queue[tail++] = start;
		while (head < tail) {
			let index = queue[head++] ?? 0;
			aroundOf(index, width, height, AROUND);
			for (let step = 0; step < 4; step++) {
				let neighbour = AROUND[step] ?? -1;
				if (neighbour < 0) continue;
				if (kinds[neighbour] !== LAND || label[neighbour] !== -1) continue;
				label[neighbour] = next;
				queue[tail++] = neighbour;
			}
		}
		next++;
	}
	return label;
}

/** Splits every component larger than `MAX_AREA_TILES` along the block grid, renumbering in row order. */
function cutLarge(components: Int32Array, width: number, height: number): Int32Array {
	let sizes = labelSizes(components);
	let columns = Math.ceil(width / NEIGHBOURHOOD_BLOCK_TILES);
	/** Each cut component's block, by `component × blocks + block`, to its piece. */
	let renumbered = new Map<number, number>();
	let pieces = new Int32Array(components.length).fill(-1);
	let blocks = columns * Math.ceil(height / NEIGHBOURHOOD_BLOCK_TILES);
	let whole = new Int32Array(sizes.length).fill(-1);
	let next = 0;
	let lastKey = -1;
	let lastPiece = -1;
	for (let y = 0, index = 0; y < height; y++) {
		let blockRow = Math.floor(y / NEIGHBOURHOOD_BLOCK_TILES) * columns;
		for (let x = 0; x < width; x++, index++) {
			let component = components[index] ?? -1;
			if (component < 0) continue;
			if ((sizes[component] ?? 0) <= MAX_AREA_TILES) {
				if (whole[component] === -1) whole[component] = next++;
				pieces[index] = whole[component] ?? -1;
				continue;
			}
			let key = component * blocks + blockRow + Math.floor(x / NEIGHBOURHOOD_BLOCK_TILES);
			if (key !== lastKey) {
				let piece = renumbered.get(key);
				if (piece === undefined) {
					piece = next++;
					renumbered.set(key, piece);
				}
				lastKey = key;
				lastPiece = piece;
			}
			pieces[index] = lastPiece;
		}
	}
	return pieces;
}

/**
 * Joins each piece smaller than `MIN_AREA_TILES` to the piece it touches most across up to
 * `MERGE_REACH` road tiles, lower labels first and ties to the lower label; a piece with no such
 * neighbour, such as an island, stays as it is.
 */
function joinSmall(
	pieces: Int32Array,
	kinds: Uint8Array,
	width: number,
	height: number,
): Int32Array {
	let sizes = labelSizes(pieces);
	let contacts = new Map<number, Map<number, number>>();
	let steps = [
		{ x: 0, y: -1 },
		{ x: -1, y: 0 },
		{ x: 1, y: 0 },
		{ x: 0, y: 1 },
	];
	for (let index = 0; index < pieces.length; index++) {
		let piece = pieces[index] ?? -1;
		if (piece < 0 || (sizes[piece] ?? 0) >= MIN_AREA_TILES) continue;
		let x = index % width;
		let y = Math.floor(index / width);
		for (let step of steps) {
			for (let reach = 1; reach <= MERGE_REACH + 1; reach++) {
				let nx = x + step.x * reach;
				let ny = y + step.y * reach;
				if (nx < 0 || ny < 0 || nx >= width || ny >= height) break;
				let other = ny * width + nx;
				if (kinds[other] === ROAD_BARRIER) continue;
				let found = pieces[other] ?? -1;
				if (found >= 0 && found !== piece) {
					let counts = contacts.get(piece) ?? new Map<number, number>();
					counts.set(found, (counts.get(found) ?? 0) + 1);
					contacts.set(piece, counts);
				}
				break;
			}
		}
	}
	let parent = new Map<number, number>();
	let root = (piece: number): number => {
		let current = piece;
		while (parent.has(current)) current = parent.get(current) ?? current;
		return current;
	};
	for (let piece of [...contacts.keys()].sort((a, b) => a - b)) {
		let best = -1;
		let most = 0;
		for (let [other, count] of contacts.get(piece) ?? []) {
			if (count > most || (count === most && other < best)) {
				best = other;
				most = count;
			}
		}
		if (best >= 0 && root(best) !== piece) parent.set(piece, root(best));
	}
	let roots = new Int32Array(sizes.length);
	for (let piece = 0; piece < roots.length; piece++) roots[piece] = root(piece);
	let joined = new Int32Array(pieces.length);
	for (let index = 0; index < pieces.length; index++) {
		let piece = pieces[index] ?? -1;
		joined[index] = piece < 0 ? piece : (roots[piece] ?? piece);
	}
	return joined;
}

/**
 * Gives each dividing road tile the area of its first labelled neighbour, north, west, east,
 * south, in two passes so a road two tiles wide is covered, and a building or segment on it still
 * answers where it is.
 */
function giveRoadsToAreas(areas: Int32Array, kinds: Uint8Array, width: number, height: number) {
	for (let pass = 0; pass < 2; pass++) {
		for (let index = 0; index < areas.length; index++) {
			if (kinds[index] !== ROAD_BARRIER || (areas[index] ?? -1) >= 0) continue;
			aroundOf(index, width, height, AROUND);
			for (let step = 0; step < 4; step++) {
				let neighbour = AROUND[step] ?? -1;
				let area = neighbour < 0 ? -1 : (areas[neighbour] ?? -1);
				if (area >= 0) {
					areas[index] = area;
					break;
				}
			}
		}
	}
}

/** The features each area's land touches: water, or a highway beside it. */
function featuresOf(areas: Int32Array, world: World, kinds: Uint8Array): Uint8Array {
	let { width, height } = world.data.config;
	let largest = 0;
	for (let index = 0; index < areas.length; index++) largest = Math.max(largest, areas[index] ?? 0);
	let features = new Uint8Array(largest + 1);
	let mark = (index: number, flag: number) => {
		aroundOf(index, width, height, AROUND);
		for (let step = 0; step < 4; step++) {
			let neighbour = AROUND[step] ?? -1;
			let area = neighbour < 0 ? -1 : (areas[neighbour] ?? -1);
			if (area >= 0) features[area] = (features[area] ?? 0) | flag;
		}
	};
	for (let index = 0; index < kinds.length; index++) {
		if (kinds[index] === WATER) mark(index, TOUCHES_WATER);
	}
	world.layers.transport.eachNonFill((x, y, value) => {
		if (HIGHWAYS.has(value)) mark(y * width + x, TOUCHES_HIGHWAY);
	});
	return features;
}

/** The area holding `point`, or -1 on water and off the map. */
function areaAt(areas: Areas, point: Point): number {
	if (point.x < 0 || point.y < 0 || point.x >= areas.width || point.y >= areas.height) return -1;
	return areas.of[point.y * areas.width + point.x] ?? -1;
}

/**
 * The neighbourhood carrying each area: the one whose anchor lies in it, the oldest when the road
 * between two went. Recomputed only when the areas change or a neighbourhood is founded.
 */
function ownersOf(world: World): Map<number, Neighbourhood> {
	let cache = areasOf(world);
	let records = world.data.neighbourhoods;
	if (cache.owners !== null && cache.owners.count === records.length) return cache.owners.byArea;
	let byArea = new Map<number, Neighbourhood>();
	for (let neighbourhood of [...records].sort((a, b) => compareIds(a.id, b.id))) {
		let area = areaAt(cache.areas, neighbourhood.anchor);
		if (area >= 0 && !byArea.has(area)) byArea.set(area, neighbourhood);
	}
	cache.owners = { count: records.length, byArea };
	return byArea;
}

/** The centre tile of a building's footprint, where it counts as standing. */
function centreOf(building: Building): Point {
	return {
		x: building.x + Math.floor(building.width / 2),
		y: building.y + Math.floor(building.height / 2),
	};
}

/** Divides a restored world's land into areas while it loads, so the first month after costs nothing here. */
export function warmNeighbourhoods(world: World) {
	areasOf(world);
}

/** The neighbourhood `point` lies in, or null on water and in land nobody has named yet. */
export function neighbourhoodAt(world: World, point: Point): Neighbourhood | null {
	let area = areaAt(areasOf(world).areas, point);
	if (area < 0) return null;
	return ownersOf(world).get(area) ?? null;
}

/** The neighbourhood a building stands in, judged at its footprint's centre. */
export function neighbourhoodOf(world: World, building: Building): Neighbourhood | null {
	return neighbourhoodAt(world, centreOf(building));
}

/** People and the first building of each area, read from the buildings once. */
interface Tally {
	residents: number;
	workers: number;
	first: Point;
	sumX: number;
	sumY: number;
	centres: Point[];
	/** Each centre's building id, in the same order. */
	ids: string[];
}

/** Residents, workers and building centres per area. */
function tally(world: World, areas: Areas): Map<number, Tally> {
	let tallies = new Map<number, Tally>();
	for (let building of Object.values(world.data.buildings)) {
		let centre = centreOf(building);
		let area = areaAt(areas, centre);
		if (area < 0) continue;
		let found = tallies.get(area);
		if (found === undefined) {
			found = { residents: 0, workers: 0, first: centre, sumX: 0, sumY: 0, centres: [], ids: [] };
			tallies.set(area, found);
		}
		found.residents += building.residents;
		found.workers += building.workers;
		found.sumX += centre.x;
		found.sumY += centre.y;
		found.centres.push(centre);
		found.ids.push(building.id);
		if (centre.y < found.first.y || (centre.y === found.first.y && centre.x < found.first.x)) {
			found.first = centre;
		}
	}
	return tallies;
}

/**
 * Every neighbourhood that carries an area, oldest first, with this month's residents and workers
 * and the point its name is drawn at. An emptied neighbourhood stays listed with no label.
 */
export function neighbourhoods(world: World): NeighbourhoodSummary[] {
	let { areas } = areasOf(world);
	let tallies = tally(world, areas);
	return [...ownersOf(world)]
		.map(([area, neighbourhood]) => {
			let found = tallies.get(area);
			return {
				neighbourhood,
				residents: found?.residents ?? 0,
				workers: found?.workers ?? 0,
				label: found === undefined ? null : labelPoint(found),
			};
		})
		.sort((a, b) => compareIds(a.neighbourhood.id, b.neighbourhood.id));
}

/** Tiles from the middle of an area's buildings within which its oldest building holds the name. */
export const LABEL_REACH_TILES = 6;

/**
 * Where an area's name is drawn: the centre of the oldest of its buildings within
 * `LABEL_REACH_TILES` of the mean of its building centres, else of the building nearest that
 * mean. It is always one of the area's own buildings, so the name stays on its streets in an
 * L-shaped or split area, and new buildings never take it over while the oldest stays in reach.
 */
function labelPoint(found: Tally): Point {
	let meanX = found.sumX / found.centres.length;
	let meanY = found.sumY / found.centres.length;
	let reach = LABEL_REACH_TILES ** 2;
	let best = found.first;
	let bestId: string | null = null;
	let nearest = Infinity;
	for (let [index, centre] of found.centres.entries()) {
		let id = found.ids[index] ?? "";
		let distance = (centre.x - meanX) ** 2 + (centre.y - meanY) ** 2;
		let rank = distance <= reach ? -1 : distance;
		let older = bestId === null || compareIds(id, bestId) < 0;
		if (rank < nearest || (rank === nearest && older)) {
			best = centre;
			bestId = id;
			nearest = rank;
		}
	}
	return best;
}

/** Each live neighbourhood's label point by id; an emptied one has none to draw. */
export type NeighbourhoodLabels = Record<string, Point>;

/** The labels last reported for each world, so a month reports them only when one moved. */
const REPORTED_LABELS = new WeakMap<World, string>();

/** Where each live neighbourhood's name is drawn now, as the snapshot carries it. */
export function neighbourhoodLabels(world: World): NeighbourhoodLabels {
	let labels: NeighbourhoodLabels = {};
	for (let { neighbourhood, label } of neighbourhoods(world)) {
		if (label !== null) labels[neighbourhood.id] = label;
	}
	return labels;
}

/** Reports the month's labels when any moved, appeared or went since the last report. */
function reportLabels(world: World, labels: NeighbourhoodLabels) {
	let key = JSON.stringify(labels);
	if (REPORTED_LABELS.get(world) === key) return;
	REPORTED_LABELS.set(world, key);
	world.changes.push({ type: "neighbourhood-labels", labels });
}

/**
 * Brings the neighbourhoods up to date with the city: a neighbourhood whose area another took is
 * marked merged and one that parted again is restored, then every unnamed area with enough
 * residents or workers is founded and named, anchored at its first building in row order. The
 * city's first name is a warm one, never place-led, since it is the first name a player sees.
 */
export function updateNeighbourhoods(world: World) {
	let { areas } = areasOf(world);
	let owners = ownersOf(world);
	for (let neighbourhood of world.data.neighbourhoods) {
		let owner = owners.get(areaAt(areas, neighbourhood.anchor));
		let into = owner === undefined || owner === neighbourhood ? undefined : owner.id;
		if (into === neighbourhood.mergedInto) continue;
		if (into === undefined) delete neighbourhood.mergedInto;
		else neighbourhood.mergedInto = into;
		report(world, neighbourhood, into === undefined ? "parted" : "merged");
	}
	let tallies = tally(world, areas);
	let taken = new Set(world.data.neighbourhoods.map(({ name }) => name.toLocaleLowerCase("es")));
	for (let area of [...tallies.keys()].sort((a, b) => a - b)) {
		let found = tallies.get(area);
		if (found === undefined || owners.has(area)) continue;
		let populous =
			found.residents >= NEIGHBOURHOOD_MIN_RESIDENTS || found.workers >= NEIGHBOURHOOD_MIN_WORKERS;
		if (!populous) continue;
		let flags = areas.features[area] ?? 0;
		let feature = featureFrom(flags);
		let first = world.data.neighbourhoods.length === 0;
		let name = drawNeighbourhoodName(world.random("names"), first ? null : feature, taken);
		taken.add(name.toLocaleLowerCase("es"));
		let neighbourhood: Neighbourhood = {
			id: `nb-${world.data.neighbourhoods.length + 1}`,
			name,
			anchor: found.first,
			feature,
			namedBy: "city",
			founded: world.data.time,
		};
		world.data.neighbourhoods.push(neighbourhood);
		owners.set(area, neighbourhood);
		report(world, neighbourhood, "founded");
	}
	let labels: NeighbourhoodLabels = {};
	for (let [area, neighbourhood] of [...owners].sort(([, a], [, b]) => compareIds(a.id, b.id))) {
		let found = tallies.get(area);
		if (found !== undefined) labels[neighbourhood.id] = labelPoint(found);
	}
	reportLabels(world, labels);
}

/** The feature a place-led name refers to, water first. */
function featureFrom(flags: number): NeighbourhoodFeature | null {
	if ((flags & TOUCHES_WATER) !== 0) return "water";
	if ((flags & TOUCHES_HIGHWAY) !== 0) return "highway";
	return null;
}

/** Whether `name` is free for a neighbourhood other than `except`, compared without case. */
export function nameIsFree(world: World, name: string, except: string): boolean {
	let wanted = name.toLocaleLowerCase("es");
	return world.data.neighbourhoods.every(
		(neighbourhood) =>
			neighbourhood.id === except || neighbourhood.name.toLocaleLowerCase("es") !== wanted,
	);
}

/** Reports a neighbourhood event with a copy of the record, which consumers keep as is. */
export function report(world: World, neighbourhood: Neighbourhood, event: NeighbourhoodEvent) {
	world.changes.push({
		type: "neighbourhood",
		event,
		neighbourhood: structuredClone(neighbourhood),
	});
}
