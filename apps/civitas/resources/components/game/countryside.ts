/**
 * The map's far view as a painted countryside, one pixel per tile: field patchworks with hedgerows,
 * mottled woods, soil that shifts warmth across the land, banks greener by the water and water
 * lighter in its shallows. Baked once per terrain change, so zooming out costs one image draw.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TERRAIN, VEGETATION } from "~/app/services/simulation/catalog";

import type { ElevationRange, Rgb } from "./relief";
import type { WorldView } from "./view";

import { hillShade, isSea, landColor, SAND_COLOR, tintHeights } from "./relief";

/** Tiles along a farm block's side: about 560 m, the large lots of open plains. */
export const FIELD_BLOCK = 56;

/** The colours a field's crop shows from afar, kept close so the town and the relief read above them. */
export const CROPS: ReadonlyArray<Rgb> = [
	[196, 178, 102],
	[150, 178, 96],
	[134, 168, 88],
	[178, 184, 106],
	[186, 162, 96],
];

/** How much a crop tints the ground's height colour; the rest stays the land's own tint. */
const CROP_TINT = 0.4;

/** A hedgerow or farm track between some neighbouring fields. */
const HEDGE: Rgb = [86, 112, 62];

/** A wood's canopy from above; mottling lightens and darkens it tile by tile. */
const CANOPY: Rgb = [46, 92, 52];

/** The shallow water along a coast or bank, which deepens into the water's own colour. */
const SHALLOWS: Rgb = [110, 170, 196];

/** Open sea far from any shore. */
const DEEP_SEA: Rgb = [30, 78, 146];

/** Inland water away from its banks. */
const RIVER: Rgb = [74, 134, 190];

/** Tiles from the shore over which the water deepens to its own colour. */
const SHALLOW_REACH = 6;

/** Tiles from water over which a bank stays greener than the land behind it. */
const BANK_REACH = 3;

/** The steepest rise between neighbours, in metres, still farmed rather than left to grass. */
const FARMABLE_RISE = 0.8;

/** Grassland on slopes and wild ground, quieter than any crop. */
const GRASSLAND: Rgb = [128, 158, 92];

/** Marsh on low ground by the water, where nothing is ploughed. */
const WETLAND: Rgb = [104, 140, 104];

/** Metres above the lowest land below which ground by the water stays marsh. */
const WETLAND_HEIGHT = 3;

/** Tiles from water within which low ground counts as marsh. */
const WETLAND_REACH = 6;

/** The pampa's own green-gold, which warms the height colour under every field and pasture. */
const PAMPA: Rgb = [158, 168, 98];

/** Tiles over which heights are averaged before shading, so a one-step rise reads as a slope. */
const RELIEF_BLUR = 3;

/** Tiles in from a wood's edge over which its outline frays into the fields around it. */
const WOOD_FRAY = 2;

/** How much stronger the far view lights slopes than the close one, so a bluff reads from afar. */
const RELIEF_GAIN = 3;

/** A stable pseudo-random value in [0, 1) for a pair of integers, the same on every draw. */
export function hash(x: number, y: number): number {
	let h = Math.imul(x, 374_761_393) + Math.imul(y, 668_265_263);
	h = Math.imul(h ^ (h >>> 13), 1_274_126_177);
	return ((h ^ (h >>> 16)) >>> 0) / 4_294_967_296;
}

/** Smooth value noise in [0, 1) with features about `scale` tiles across. */
export function noise(x: number, y: number, scale: number): number {
	let gx = x / scale;
	let gy = y / scale;
	let x0 = Math.floor(gx);
	let y0 = Math.floor(gy);
	let fx = smooth(gx - x0);
	let fy = smooth(gy - y0);
	let top = hash(x0, y0) + (hash(x0 + 1, y0) - hash(x0, y0)) * fx;
	let bottom = hash(x0, y0 + 1) + (hash(x0 + 1, y0 + 1) - hash(x0, y0 + 1)) * fx;
	return top + (bottom - top) * fy;
}

/** Eases a fraction so noise has no creases at its grid lines. */
function smooth(t: number): number {
	return t * t * (3 - 2 * t);
}

/** Where a tile sits in the field patchwork: which field it belongs to and whether it is an edge. */
export interface FieldCell {
	field: number;
	edge: boolean;
}

/**
 * The field at `x`,`y`. Farm blocks sit in rows offset from each other like bricks, so no line
 * runs across the map; most blocks are one lot, some split in two, and only some of the lines
 * between fields carry a hedgerow.
 */
export function fieldAt(x: number, y: number): FieldCell {
	let by = Math.floor(y / FIELD_BLOCK);
	let shifted = x + Math.floor(hash(by, 17) * FIELD_BLOCK);
	let bx = Math.floor(shifted / FIELD_BLOCK);
	let seed = hash(bx, by);
	let left = shifted - bx * FIELD_BLOCK;
	let top = y - by * FIELD_BLOCK;
	let split = seed < 0.4 ? Math.floor(FIELD_BLOCK * (0.35 + seed * 0.75)) : -1;
	let second = split >= 0 && (seed * 13) % 1 < 0.5 ? left >= split : top >= split;
	let across = split >= 0 && (seed * 13) % 1 < 0.5;
	let edge =
		(left === 0 && hash(bx, by * 3) < 0.45) ||
		(top === 0 && hash(bx * 3, by) < 0.45) ||
		(split >= 0 && (across ? left : top) === split);
	let field = Math.floor(hash(bx * 2 + (second ? 1 : 0), by) * 1_000_000);
	return { field, edge };
}

/** Each tile's distance in tiles to the nearest tile of the other kind, land or water, up to `cap`. */
export function shoreDistances(water: Uint8Array, width: number, height: number, cap: number) {
	let distance = new Uint8Array(width * height).fill(cap);
	let queue = new Int32Array(width * height);
	let head = 0;
	let tail = 0;
	for (let index = 0; index < water.length; index++) {
		let x = index % width;
		let y = (index - x) / width;
		let kind = water[index];
		let shore =
			(x > 0 && water[index - 1] !== kind) ||
			(x + 1 < width && water[index + 1] !== kind) ||
			(y > 0 && water[index - width] !== kind) ||
			(y + 1 < height && water[index + width] !== kind);
		if (!shore) continue;
		distance[index] = 1;
		queue[tail++] = index;
	}
	while (head < tail) {
		let index = queue[head++] ?? 0;
		let next = (distance[index] ?? cap) + 1;
		if (next >= cap) continue;
		let x = index % width;
		for (let neighbour of [
			x > 0 ? index - 1 : -1,
			x + 1 < width ? index + 1 : -1,
			index - width,
			index + width,
		]) {
			if (neighbour < 0 || neighbour >= water.length) continue;
			if (water[neighbour] !== water[index] || (distance[neighbour] ?? 0) <= next) continue;
			distance[neighbour] = next;
			queue[tail++] = neighbour;
		}
	}
	return distance;
}

/** Mixes `b` into `a` by `t`, from 0 (all `a`) to 1 (all `b`). */
function mix(a: Rgb, b: Rgb, t: number): Rgb {
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * The countryside's RGBA pixels, one per tile. Height still tints the land beneath the fields and
 * woods, and hill shading still lights it, so relief reads through the patchwork.
 */
export function countrysidePixels(
	view: WorldView,
	range: ElevationRange,
): Uint8ClampedArray<ArrayBuffer> {
	let { width, height } = view;
	let count = width * height;
	let water = new Uint8Array(count);
	let trees = new Uint8Array(count);
	let meters = new Float32Array(count);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			water[index] = view.layers.terrain.get({ x, y }) === TERRAIN.water ? 1 : 0;
			trees[index] = view.layers.vegetation.get({ x, y }) === VEGETATION.trees ? 1 : 0;
			meters[index] = view.layers.elevation.get({ x, y }) * view.elevationStep;
		}
	}
	let relief = blurred(meters, width, height, RELIEF_BLUR);
	let tints = tintHeights(view, range);
	let woods = { trees, edges: shoreDistances(trees, width, height, WOOD_FRAY + 1) };
	let shore = shoreDistances(
		water,
		width,
		height,
		Math.max(SHALLOW_REACH, BANK_REACH, WETLAND_REACH) + 1,
	);
	let pixels = new Uint8ClampedArray(count * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			let color = tileColor(view, range, { relief, tints }, water, shore, woods, x, y);
			let offset = index * 4;
			pixels[offset] = color[0];
			pixels[offset + 1] = color[1];
			pixels[offset + 2] = color[2];
			pixels[offset + 3] = 255;
		}
	}
	return pixels;
}

/** Which tiles are wooded, and each tile's distance in tiles to a wood's outline. */
interface Woods {
	trees: Uint8Array;
	edges: Uint8Array;
}

/** Each tile's height blurred for its slope and lowland, and the height it is tinted by. */
interface Heights {
	relief: Float32Array;
	tints: Float32Array;
}

/** One tile of the countryside: water by depth, beach, wood, field or wild ground, then lit. */
function tileColor(
	view: WorldView,
	range: ElevationRange,
	heights: Heights,
	water: Uint8Array,
	shore: Uint8Array,
	woods: Woods,
	x: number,
	y: number,
): Rgb {
	let index = y * view.width + x;
	let reach = shore[index] ?? SHALLOW_REACH;
	if (water[index] === 1) {
		let deep = isSea(view, x, y) ? DEEP_SEA : RIVER;
		let depth = Math.min(1, (reach - 1) / SHALLOW_REACH);
		return mix(SHALLOWS, deep, depth * (0.92 + noise(x, y, 9) * 0.08));
	}
	let here = heights.relief[index] ?? 0;
	let rise = slope(heights.relief, view.width, view.height, x, y);
	let base = landColor(heights.tints[index] ?? here, range);
	let soil = noise(x, y, 70);
	base = mix(base, mix(PAMPA, [176, 164, 96], soil), 0.3);
	let low = here - range.min < WETLAND_HEIGHT && reach <= WETLAND_REACH;
	let wood = wooded(woods.trees[index] === 1, woods.edges[index] ?? WOOD_FRAY + 1, x, y);
	let color = surface(view, base, rise, reach, low, wood, x, y);
	let shade = hillShade(rise * RELIEF_GAIN) * (0.97 + noise(x, y, 5) * 0.06);
	return [color[0] * shade, color[1] * shade, color[2] * shade];
}

/**
 * Unploughed monte: pasture broken by tufts of scrub and the odd tree crown, so a wild patch
 * reads as rough ground with a frayed edge rather than one flat shape.
 */
function scrub(base: Rgb, x: number, y: number): Rgb {
	let pasture = mix(mix(base, [96, 134, 72], 0.6), [84, 122, 66], noise(x, y, 5) * 0.6);
	let tuft = hash(x * 7, y * 3);
	if (tuft > 0.72) return mix(pasture, mix(CANOPY, [70, 112, 62], noise(x, y, 2)), 0.6);
	if (tuft > 0.4) return mix(pasture, [78, 114, 62], 0.35);
	return pasture;
}

/**
 * Whether a tile shows tree crowns from afar, given `edge`, its distance in tiles to the wood's
 * outline: near it a wood thins and a few trees stand outside, so the outline frays.
 */
function wooded(inside: boolean, edge: number, x: number, y: number): boolean {
	if (edge > WOOD_FRAY) return inside;
	let ragged = noise(x, y, 4) * 0.6 + hash(x, y) * 0.4;
	return inside ? ragged > 0.32 : ragged > 0.78;
}

/**
 * `values` averaged over a square `radius` tiles out each way, in two passes along each axis,
 * clamping at the map's edges.
 */
function blurred(values: Float32Array, width: number, height: number, radius: number) {
	let across = new Float32Array(values.length);
	let result = new Float32Array(values.length);
	let span = radius * 2 + 1;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let sum = 0;
			for (let d = -radius; d <= radius; d++) {
				sum += values[y * width + Math.min(width - 1, Math.max(0, x + d))] ?? 0;
			}
			across[y * width + x] = sum / span;
		}
	}
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let sum = 0;
			for (let d = -radius; d <= radius; d++) {
				sum += across[Math.min(height - 1, Math.max(0, y + d)) * width + x] ?? 0;
			}
			result[y * width + x] = sum / span;
		}
	}
	return result;
}

/**
 * Metres the ground rises toward the north-west light across a tile, from its neighbours on
 * both sides, so a bluff's whole face shades rather than one row of its edge.
 */
function slope(meters: Float32Array, width: number, height: number, x: number, y: number): number {
	let at = (dx: number, dy: number) => {
		let nx = Math.min(width - 1, Math.max(0, x + dx));
		let ny = Math.min(height - 1, Math.max(0, y + dy));
		return meters[ny * width + nx] ?? 0;
	};
	return (at(1, 1) - at(-1, -1) + (at(1, 0) - at(-1, 0)) * 0.5 + (at(0, 1) - at(0, -1)) * 0.5) / 2;
}

/**
 * What covers dry ground: sand on beaches, canopy in woods, marsh on low ground by the water,
 * grass on slopes and wild patches, and fields on the gentle land between.
 */
function surface(
	view: WorldView,
	base: Rgb,
	rise: number,
	reach: number,
	low: boolean,
	wood: boolean,
	x: number,
	y: number,
): Rgb {
	if (view.layers.terrain.get({ x, y }) === TERRAIN.sand) return SAND_COLOR;
	if (wood) {
		let crown = mix([34, 74, 42], [84, 128, 68], hash(x, y));
		return mix(crown, mix(CANOPY, [64, 110, 60], noise(x, y, 3)), 0.45);
	}
	if (low) return mix(WETLAND, [90, 128, 112], noise(x, y, 4));
	let bank = reach <= BANK_REACH ? (BANK_REACH + 1 - reach) / (BANK_REACH + 1) : 0;
	let wild = noise(x, y, 120) + (noise(x, y, 7) - 0.5) * 0.12 + (hash(x, y) - 0.5) * 0.05 < 0.22;
	if (wild && bank === 0) return scrub(base, x, y);
	if (bank > 0 || Math.abs(rise) > FARMABLE_RISE) {
		let grass = mix(base, GRASSLAND, 0.3);
		return mix(mix(grass, [112, 146, 84], noise(x, y, 6) * 0.5), [92, 150, 78], bank * 0.5);
	}
	let cell = fieldAt(x, y);
	if (cell.edge) return mix(base, HEDGE, 0.22);
	let crop = CROPS[cell.field % CROPS.length] ?? base;
	return mix(base, crop, CROP_TINT);
}
