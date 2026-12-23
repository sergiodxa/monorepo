/**
 * How the map shows height, the way a topographic map does: land tinted from dark green on the
 * lowest ground through light green, tan and brown to pale grey on the highest, water shaded by
 * whether it is the sea or an inland surface, contour spacing and a legend in real metres.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/simulation/geometry";

import { TERRAIN } from "~/app/services/simulation/catalog";
import { SEA_LEVEL, levelFor } from "~/app/services/simulation/elevation";

import type { WorldView } from "./view";

/** An opaque colour as red, green and blue bytes. */
export type Rgb = readonly [number, number, number];

/** The lowest and highest land on the map, in metres; the tint stretches across it. */
export interface ElevationRange {
	min: number;
	max: number;
}

/**
 * The hypsometric ramp, from the map's lowest land (0) to its highest (1). Scaling to the map's
 * own range keeps a flat city's few metres of relief visible.
 */
const RAMP: ReadonlyArray<{ at: number; color: Rgb }> = [
	{ at: 0, color: [62, 122, 66] },
	{ at: 0.3, color: [143, 191, 106] },
	{ at: 0.55, color: [214, 204, 140] },
	{ at: 0.8, color: [168, 124, 82] },
	{ at: 1, color: [232, 228, 222] },
];

/** Open sea, darker than any inland water so the coastline reads at a glance. */
export const SEA_COLOR: Rgb = [38, 96, 168];

/** Lakes and rivers, whose surface sits above sea level. */
export const INLAND_WATER_COLOR: Rgb = [92, 156, 218];

/** Beaches, shaded by the light like the land around them. */
export const SAND_COLOR: Rgb = [226, 208, 150];

/** Contour spacings a map may use, in metres, smallest first. */
const CONTOUR_STEPS: ReadonlyArray<number> = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500];

/** The most contour lines a map's relief is split into, so they stay a hint rather than a mesh. */
const MAX_CONTOURS = 8;

/** A tile's height in metres: its elevation code times the world's step. */
export function elevationAt(view: WorldView, x: number, y: number): number {
	return view.layers.elevation.get({ x, y }) * view.elevationStep;
}

/** Whether a water tile is the sea, which sits at sea level; lakes and rivers keep their surface. */
export function isSea(view: WorldView, x: number, y: number): boolean {
	return elevationAt(view, x, y) === SEA_LEVEL;
}

/**
 * The height the grade tool levels to: that of the tile where the drag starts, so pressing on
 * some ground and dragging extends its level across the area.
 */
export function gradeHeight(view: WorldView, start: Point): number {
	return elevationAt(view, start.x, start.y);
}

/**
 * `metres` rounded to the height the engine can build, a whole elevation step within the map's
 * range, so the price and the notice name the level the ground actually takes.
 */
export function snapHeight(view: WorldView, metres: number): number {
	return levelFor(metres, view.elevationStep) * view.elevationStep;
}

/** The range of land heights on the map, `{ min: 0, max: 0 }` for a map without land. */
export function landRange(view: WorldView): ElevationRange {
	let min = Infinity;
	let max = -Infinity;
	for (let y = 0; y < view.height; y++) {
		for (let x = 0; x < view.width; x++) {
			if (view.layers.terrain.get({ x, y }) === TERRAIN.water) continue;
			let meters = elevationAt(view, x, y);
			if (meters < min) min = meters;
			if (meters > max) max = meters;
		}
	}
	return min === Infinity ? { min: 0, max: 0 } : { min, max };
}

/** The land colour for `meters`, interpolated along the ramp across `range`. */
export function landColor(meters: number, range: ElevationRange): Rgb {
	let span = range.max - range.min;
	let t = span <= 0 ? 0.3 : Math.max(0, Math.min(1, (meters - range.min) / span));
	for (let index = 1; index < RAMP.length; index++) {
		let high = RAMP[index];
		let low = RAMP[index - 1];
		if (high === undefined || low === undefined || t > high.at) continue;
		let f = (t - low.at) / (high.at - low.at);
		return [
			Math.round(low.color[0] + (high.color[0] - low.color[0]) * f),
			Math.round(low.color[1] + (high.color[1] - low.color[1]) * f),
			Math.round(low.color[2] + (high.color[2] - low.color[2]) * f),
		];
	}
	return RAMP[RAMP.length - 1]?.color ?? [255, 255, 255];
}

/**
 * The contour spacing for `range`: the smallest step that splits the relief into at most
 * `MAX_CONTOURS` bands, or null for relief too flat to need any.
 */
export function contourInterval(range: ElevationRange): number | null {
	let span = range.max - range.min;
	if (span <= 0) return null;
	return CONTOUR_STEPS.find((step) => span / step <= MAX_CONTOURS) ?? null;
}

/**
 * The brightness factor hill-shading gives a tile lit from the north-west: above 1 on slopes
 * facing the light, below 1 on slopes facing away, 1 on flat ground.
 *
 * @param rise Metres the tile stands above its north-west neighbour.
 */
export function hillShade(rise: number): number {
	return 1 + Math.max(-0.22, Math.min(0.22, rise * 0.035));
}

/** Tiles out each way the ground's tint averages heights over, about 160 m. */
const TINT_REACH = 16;

/** The relief, in metres, below which a tile's own height counts for less than its area's. */
const MIN_TINT_SPAN = 50;

/**
 * The height each tile is tinted by: its area's average, plus its own difference from it, damped
 * on gently rolling maps. Natural ground keeps its colour, and a plateau graded a step or two
 * shifts a shade, so its edges read through hill shading rather than as a pale square.
 */
export function tintHeights(view: WorldView, range: ElevationRange): Float32Array {
	let { width, height } = view;
	let raw = new Float32Array(width * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) raw[y * width + x] = elevationAt(view, x, y);
	}
	let area = boxAverage(boxAverage(raw, width, height, 1, width), height, width, width, 1);
	let damp = Math.min(1, (range.max - range.min) / MIN_TINT_SPAN);
	let tint = new Float32Array(raw.length);
	for (let index = 0; index < raw.length; index++) {
		let around = area[index] ?? 0;
		tint[index] = around + ((raw[index] ?? 0) - around) * damp;
	}
	return tint;
}

/**
 * `values` averaged over {@link TINT_REACH} cells each way along one axis with a running sum,
 * clamped at the map's edges: `lines` lines of `length` cells, `step` apart within a line and
 * `stride` apart between lines.
 */
function boxAverage(
	values: Float32Array,
	length: number,
	lines: number,
	step: number,
	stride: number,
): Float32Array {
	let result = new Float32Array(values.length);
	let span = TINT_REACH * 2 + 1;
	for (let line = 0; line < lines; line++) {
		let at = (cell: number) =>
			values[line * stride + Math.min(length - 1, Math.max(0, cell)) * step] ?? 0;
		let sum = 0;
		for (let cell = -TINT_REACH; cell <= TINT_REACH; cell++) sum += at(cell);
		for (let cell = 0; cell < length; cell++) {
			result[line * stride + cell * step] = sum / span;
			sum += at(cell + TINT_REACH + 1) - at(cell - TINT_REACH);
		}
	}
	return result;
}

/**
 * One RGBA pixel per tile: land in its tint, hill-shaded, water by its kind. A renderer scales
 * the image up to the zoom, so the tint costs one pass per terrain change instead of per frame.
 */
export function terrainPixels(
	view: WorldView,
	range: ElevationRange,
): Uint8ClampedArray<ArrayBuffer> {
	let pixels = new Uint8ClampedArray(view.width * view.height * 4);
	let tints = tintHeights(view, range);
	for (let y = 0; y < view.height; y++) {
		for (let x = 0; x < view.width; x++) {
			let offset = (y * view.width + x) * 4;
			let color = tileColor(view, range, tints[y * view.width + x] ?? 0, x, y);
			pixels[offset] = color[0];
			pixels[offset + 1] = color[1];
			pixels[offset + 2] = color[2];
			pixels[offset + 3] = 255;
		}
	}
	return pixels;
}

/**
 * One tile's colour: water by its kind, sand as a beach, land by its tint height, all lit by its
 * own slope.
 */
function tileColor(
	view: WorldView,
	range: ElevationRange,
	tint: number,
	x: number,
	y: number,
): Rgb {
	if (view.layers.terrain.get({ x, y }) === TERRAIN.water) {
		return isSea(view, x, y) ? SEA_COLOR : INLAND_WATER_COLOR;
	}
	let meters = elevationAt(view, x, y);
	let sand = view.layers.terrain.get({ x, y }) === TERRAIN.sand;
	let base = sand ? SAND_COLOR : landColor(tint, range);
	let neighbor = x > 0 && y > 0 ? elevationAt(view, x - 1, y - 1) : meters;
	let shade = hillShade(meters - neighbor);
	return [
		Math.min(255, Math.round(base[0] * shade)),
		Math.min(255, Math.round(base[1] * shade)),
		Math.min(255, Math.round(base[2] * shade)),
	];
}

/**
 * The tile edges where the ground crosses a contour, as `[x1, y1, x2, y2]` segments in tile
 * coordinates. Water and shorelines carry none, since the shore already draws that line.
 */
export function contourSegments(view: WorldView, interval: number): number[][] {
	let segments: number[][] = [];
	let band = (x: number, y: number) => Math.floor(elevationAt(view, x, y) / interval);
	let land = (x: number, y: number) => view.layers.terrain.get({ x, y }) !== TERRAIN.water;
	for (let y = 0; y < view.height; y++) {
		for (let x = 0; x < view.width; x++) {
			if (!land(x, y)) continue;
			if (x + 1 < view.width && land(x + 1, y) && band(x, y) !== band(x + 1, y)) {
				segments.push([x + 1, y, x + 1, y + 1]);
			}
			if (y + 1 < view.height && land(x, y + 1) && band(x, y) !== band(x, y + 1)) {
				segments.push([x, y + 1, x + 1, y + 1]);
			}
		}
	}
	return segments;
}

/** The legend's marks: evenly spaced heights across `range`, in whole metres, with their colours. */
export function legendStops(
	range: ElevationRange,
	count = 5,
): Array<{ meters: number; color: Rgb }> {
	if (range.max <= range.min) return [{ meters: range.min, color: landColor(range.min, range) }];
	let stops: Array<{ meters: number; color: Rgb }> = [];
	for (let index = 0; index < count; index++) {
		let meters = Math.round(range.min + ((range.max - range.min) * index) / (count - 1));
		stops.push({ meters, color: landColor(meters, range) });
	}
	return stops;
}

/** A colour as a CSS `rgb()` value. */
export function cssColor(color: Rgb): string {
	return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
}
