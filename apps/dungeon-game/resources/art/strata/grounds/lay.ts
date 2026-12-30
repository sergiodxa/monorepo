/**
 * Lays the ground of a room over its usual floor: another one when it is its turn, patches of a second one by the
 * walls, and the paths people wore between its doors. It asks the tiles where there is floor, so a room can have any
 * shape, and decides everything from a stream of its own, so a room always looks the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Room, Vector } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { TILE as UNITS } from "~/app/services/game/floor";
import { LIT } from "~/app/services/game/world/lit";

import type { Placement } from "../../layout";
import type { Pixels } from "../../sprite";

import { clearPixels } from "../../imprint";
import { grain, TILE as CELL } from "../../sketch";

import { SWATCH } from "./patterns";

/** The other grounds of a style as numbers, one swatch each. */
export interface PaintedGrounds {
	others: readonly [Pixels, Pixels];
	path: Pixels;
}

/** A room whose ground is laid, with the pillars it had when it was first seen. */
export interface Grounded extends Pick<Room, "id" | "tiles"> {
	world: Pick<RoomWorld, "adorned" | "bed" | "ground" | "kind">;
	pillars: ReadonlyArray<Vector>;
}

/** How far apart the points are where paths and patches are decided, in pixels. */
const STEP = 8;

/** Half the width of a path, in pixels, how much its sides wander, and how much of its ground covers the one under it. */
const PATH = { half: 17, wander: 16, ragged: 5, cover: 0.78, edge: 0.4 } as const;

/** How far from the walls a patch can be, in pixels, how rare it is there, and how ragged its edge. */
const PATCH = { reach: 88, least: 0.42, most: 0.6, ragged: 0.05, spread: 84 } as const;

/** How much of its light the lower edge of a patch keeps. */
const RIM = 0.72;

/** Whether a room has the other grounds of its style: any but the lit ones and those with scenery of their own. */
export function hasGrounds({ adorned, kind }: Pick<RoomWorld, "adorned" | "kind">): boolean {
	return adorned !== true && !LIT.some((lit) => lit === kind);
}

/** Which ground a room has: its usual one with 0, or one of the others. Rooms one after another never share it. */
export function turnOf(
	{ id }: Pick<Room, "id">,
	{ floor, seed }: { floor: number; seed: number },
): number {
	let turn = createRandom(seed).derive(`grounds-${floor}`).int(0, 2) + id;
	return ((turn % 3) + 3) % 3;
}

/** Soft noise from 0 to 1 decided every so many pixels. */
function cloud(x: number, y: number, step: number, salt: number): number {
	let ease = (share: number) => share * share * (3 - 2 * share);
	let [column, row] = [Math.floor(x / step), Math.floor(y / step)];
	let [across, down] = [ease(x / step - column), ease(y / step - row)];
	let mix = (one: number, other: number, share: number) => one + (other - one) * share;
	return mix(
		mix(grain(column, row, salt), grain(column + 1, row, salt), across),
		mix(grain(column, row + 1, salt), grain(column + 1, row + 1, salt), across),
		down,
	);
}

/** Whether somebody can walk on each tile of a room. */
type IsFree = (x: number, y: number) => boolean;

/** Where people come in: every run of open floor on the edge of a room. */
function doorsOf(tiles: ReadonlyArray<string>): Array<{ middle: Vector; tile: Vector }> {
	let [last, bottom] = [tiles[0]!.length - 1, tiles.length - 1];
	let sides = [
		Array.from({ length: last + 1 }, (_, x) => ({ x, y: 0 })),
		Array.from({ length: last + 1 }, (_, x) => ({ x, y: bottom })),
		Array.from({ length: bottom + 1 }, (_, y) => ({ x: 0, y })),
		Array.from({ length: bottom + 1 }, (_, y) => ({ x: last, y })),
	];
	let runs = sides.flatMap((side) => {
		let found: Vector[][] = [[]];
		for (let at of side) {
			if (tiles[at.y]![at.x] === ".") found.at(-1)!.push(at);
			else if (found.at(-1)!.length > 0) found.push([]);
		}
		return found.filter((run) => run.length > 0);
	});
	return runs.map((run) => {
		let [first, end] = [run[0]!, run.at(-1)!];
		return {
			middle: { x: (first.x + end.x) / 2, y: (first.y + end.y) / 2 },
			tile: run[run.length >> 1]!,
		};
	});
}

/** The steps from every tile to a place over free ground, by the tile that comes next. */
function walksTo(isFree: IsFree, to: Vector, columns: number): Map<number, Vector | null> {
	let came = new Map<number, Vector | null>([[to.y * columns + to.x, null]]);
	let queue = [to];
	for (let here of queue) {
		for (let [across, down] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
			[1, 1],
			[-1, 1],
			[1, -1],
			[-1, -1],
		] as const) {
			let next = { x: here.x + across, y: here.y + down };
			let key = next.y * columns + next.x;
			let isOpen = isFree(next.x, next.y) && isFree(here.x, next.y) && isFree(next.x, here.y);
			if (!isOpen || came.has(key)) continue;
			came.set(key, here);
			queue.push(next);
		}
	}
	return came;
}

/** Rounds the corners of a line of points, leaving its two ends where they are. */
function soften(points: ReadonlyArray<Vector>): Vector[] {
	return points.flatMap((at, index) => {
		let next = points[index + 1];
		if (next === undefined) return [at];
		let between = (share: number) => ({
			x: at.x + (next.x - at.x) * share,
			y: at.y + (next.y - at.y) * share,
		});
		return index === 0 ? [at, between(0.75)] : [between(0.25), between(0.75)];
	});
}

/** Where people walk from each door to the middle of a room, as points a few pixels apart. */
function pathOf(tiles: ReadonlyArray<string>, isFree: IsFree): Vector[] {
	let [columns, rows] = [tiles[0]!.length, tiles.length];
	let far = (x: number, y: number) => Math.hypot(x - columns / 2, y - rows / 2 - 1);
	let hub: Vector | null = null;
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < columns; x++) {
			let isWide = isFree(x, y) && isFree(x + 1, y);
			if (isWide && (hub === null || far(x, y) < far(hub.x, hub.y))) hub = { x, y };
		}
	}
	if (hub === null) return [];
	let came = walksTo(isFree, hub, columns);
	return doorsOf(tiles).flatMap(({ middle, tile }) => {
		let steps = [middle];
		if (!came.has(tile.y * columns + tile.x)) return [];
		for (let here = came.get(tile.y * columns + tile.x); here;) {
			steps.push(here);
			here = came.get(here.y * columns + here.x);
		}
		let line = steps.map(({ x, y }) => ({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL }));
		return soften(soften(soften(line)));
	});
}

/** How far a pixel is from the closest wall across or down, up to three tiles. */
function fromWall(tiles: ReadonlyArray<string>, x: number, y: number): number {
	let [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)];
	let isWall = (across: number, down: number) => tiles[down]?.[across] === "#";
	let far: number = PATCH.reach;
	for (let step = 1; step < 4; step++) {
		if (isWall(column - step, row)) far = Math.min(far, (step - 1) * CELL + (x % CELL));
		if (isWall(column + step, row)) far = Math.min(far, step * CELL - (x % CELL));
		if (isWall(column, row - step)) far = Math.min(far, (step - 1) * CELL + (y % CELL));
		if (isWall(column, row + step)) far = Math.min(far, step * CELL - (y % CELL));
	}
	return far;
}

/** A value for every point of a room, STEP pixels apart, that is over 0 where something is. */
interface Field {
	values: Float32Array;
	columns: number;
	/** The most the grain of its edge moves it. */
	ragged: number;
	salt: number;
}

/** How deep in something a whole square has to be to need no look at its pixels. */
const DEEP = 0.001;

/**
 * Tells for each pixel of a square between four points how deep in something it is, over 0 when it is there. Most
 * squares are decided whole: nothing of it is there, or all of it is.
 */
function readSquare({ columns, ragged, salt, values }: Field, column: number, row: number) {
	let at = row * columns + column;
	let [a, b, c, d] = [
		values[at]!,
		values[at + 1]!,
		values[at + columns]!,
		values[at + columns + 1]!,
	];
	if (Math.max(a, b, c, d) <= -ragged) return null;
	let least = Math.min(a, b, c, d);
	let slope = (Math.max(a, b, c, d) - least) / STEP;
	if (least - slope > ragged + DEEP) return "all";
	return (x: number, y: number): number => {
		let [across, down] = [x / STEP - column, y / STEP - row];
		let top = a + (b - a) * across;
		let bottom = c + (d - c) * across;
		let rough = (grain(x >> 1, y >> 1, salt) - 0.5) * 2 * ragged;
		return top + (bottom - top) * down + rough;
	};
}

/** Decides where paths go. */
function fieldOfPath(tiles: ReadonlyArray<string>, isFree: IsFree, salt: number): Field {
	let columns = (tiles[0]!.length * CELL) / STEP + 1;
	let rows = (tiles.length * CELL) / STEP + 1;
	let reach = PATH.half + PATH.wander;
	let far = new Float32Array(columns * rows).fill(reach + STEP);
	let span = Math.ceil(reach / STEP) + 1;
	for (let point of pathOf(tiles, isFree)) {
		let [column, row] = [Math.round(point.x / STEP), Math.round(point.y / STEP)];
		for (let y = Math.max(0, row - span); y <= Math.min(rows - 1, row + span); y++) {
			for (let x = Math.max(0, column - span); x <= Math.min(columns - 1, column + span); x++) {
				let here = Math.hypot(x * STEP - point.x, y * STEP - point.y);
				let index = y * columns + x;
				if (here < far[index]!) far[index] = here;
			}
		}
	}
	let values = far.map((here, index) => {
		let [x, y] = [(index % columns) * STEP, Math.floor(index / columns) * STEP];
		return PATH.half + (cloud(x, y, 18, salt) - 0.5) * PATH.wander - here;
	});
	return { values, columns, ragged: PATH.ragged / 2, salt: salt + 1 };
}

/** Decides where patches show: more of them the closer to a wall, and hardly any where people fight. */
function fieldOfPatches(tiles: ReadonlyArray<string>, salt: number): Field {
	let columns = (tiles[0]!.length * CELL) / STEP + 1;
	let rows = (tiles.length * CELL) / STEP + 1;
	let values = new Float32Array(columns * rows);
	for (let index = 0; index < values.length; index++) {
		let [x, y] = [(index % columns) * STEP, Math.floor(index / columns) * STEP];
		let away = Math.min(1, fromWall(tiles, x, y) / PATCH.reach);
		values[index] = cloud(x, y, PATCH.spread, salt) - PATCH.least - away * PATCH.most;
	}
	return { values, columns, ragged: PATCH.ragged / 2, salt: salt + 1 };
}

/** Tells how deep inside something a pixel is, over 0 when it is in it. */
type Reading = ReturnType<typeof readSquare>;

/** What a pixel can be covered with, from the bottom to the top. */
interface Layers {
	whole: Pixels | null;
	second: Pixels;
	path: Pixels;
	/** Where the second ground shows, in the square being painted. */
	patch: Reading;
	/** Where people walk, in the square being painted. */
	steps: Reading;
}

/** Covers one pixel of a room, leaving it clear where its usual floor shows. */
function paintPixel(
	{ data, width }: Pixels,
	{ patch, path, second, steps, whole }: Layers,
	x: number,
	y: number,
): void {
	let at = (y * width + x) * 4;
	let from = ((y % SWATCH) * SWATCH + (x % SWATCH)) * 4;
	let depthOf = (reading: Reading, column: number, row: number) => {
		if (reading === null) return 0;
		return reading === "all" ? PATH.half : reading(column, row);
	};
	let isPatch = depthOf(patch, x, y) > 0;
	let ground = isPatch ? second : whole;
	if (ground !== null) {
		for (let part = 0; part < 4; part++) data[at + part] = ground.data[from + part]!;
	}
	let isRim = isPatch && (depthOf(patch, x + 1, y) <= 0 || depthOf(patch, x, y + 1) <= 0);
	if (isRim) shade(data, at);
	let depth = depthOf(steps, x, y);
	if (depth > 0) blend(data, at, path.data, from, depth > 2 ? PATH.cover : PATH.edge);
}

/** Covers a whole square of a room with one ground, a row at a time. */
function copySquare({ data, width }: Pixels, from: Pixels, x: number, y: number): void {
	let [left, top] = [x % SWATCH, y % SWATCH];
	for (let row = 0; row < STEP; row++) {
		let start = ((top + row) * SWATCH + left) * 4;
		data.set(from.data.subarray(start, start + STEP * 4), ((y + row) * width + x) * 4);
	}
}

/** Covers a square of a room, pixel by pixel only where a patch ends or somebody walks. */
function paintSquare(laid: Pixels, layers: Layers, column: number, row: number): void {
	let { patch, second, steps, whole } = layers;
	let [x, y] = [column * STEP, row * STEP];
	if (steps === null && (patch === null || patch === "all")) {
		let ground = patch === null ? whole : second;
		if (ground !== null) copySquare(laid, ground, x, y);
		return;
	}
	for (let index = 0; index < STEP * STEP; index++) {
		paintPixel(laid, layers, x + (index % STEP), y + Math.floor(index / STEP));
	}
}

/** Lays the other grounds of a room as a picture that goes over its usual floor, clear where that one shows. */
export function layGrounds(
	{ others, path }: PaintedGrounds,
	{ id, pillars, tiles, world }: Grounded,
	floor: ReadonlyArray<Placement>,
	place: { floor: number; seed: number },
): Pixels {
	let width = tiles[0]!.length * CELL;
	let laid = clearPixels(width, tiles.length * CELL);
	let salt = createRandom(place.seed).derive(`ground-${place.floor}-${id}`).int(1, 1_000_000);
	let blocked = new Set(pillars.map(({ x, y }) => `${x / UNITS},${y / UNITS}`));
	let terrain = world.bed ?? world.ground;
	let isFree = (x: number, y: number) => {
		let key = terrain[y]?.[x] ?? ".";
		return tiles[y]?.[x] === "." && (key === "." || key === "^") && !blocked.has(`${x},${y}`);
	};
	let turn = turnOf({ id }, place);
	let layers: Layers = {
		whole: turn === 0 ? null : others[turn - 1]!,
		second: others[turn === 1 ? 1 : 0]!,
		path,
		patch: null,
		steps: null,
	};
	let walked = fieldOfPath(tiles, isFree, salt);
	let patched = fieldOfPatches(tiles, salt + 10);
	for (let { tile, x: left, y: top } of floor) {
		if (!tile.startsWith("slab-")) continue;
		let [from, start] = [(left / UNITS) * CELL, (top / UNITS) * CELL];
		for (let row = start / STEP; row < (start + CELL) / STEP; row++) {
			for (let column = from / STEP; column < (from + CELL) / STEP; column++) {
				layers.patch = readSquare(patched, column, row);
				layers.steps = readSquare(walked, column, row);
				paintSquare(laid, layers, column, row);
			}
		}
	}
	return laid;
}

/** Takes light off a pixel. */
function shade(data: Uint8ClampedArray, at: number): void {
	for (let part = at; part < at + 3; part++) data[part] = data[part]! * RIM;
}

/** Lays a share of a color over a pixel, which can be clear. */
function blend(
	data: Uint8ClampedArray,
	at: number,
	from: Uint8ClampedArray,
	source: number,
	share: number,
): void {
	let isClear = data[at + 3] === 0;
	for (let part = 0; part < 3; part++) {
		let under = isClear ? from[source + part]! : data[at + part]!;
		data[at + part] = under + (from[source + part]! - under) * share;
	}
	if (isClear) data[at + 3] = share * 255;
}
