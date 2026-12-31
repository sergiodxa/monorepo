/**
 * Draws figures by their volumes: balls, limbs and flat shapes in two or three tones, each group with
 * one dark outline around it. A creature drawn this way moves by its joints, so every pose keeps the
 * proportions of the first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PaletteOf } from "@sdxc/pixel-art";

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid, Palette } from "../sprite";

import { rowsOf } from "../bitmap";

/** A place on a drawing, in pixels, where whole numbers are the edges between them. */
export type Point = readonly [x: number, y: number];

/** The keys of a volume from its light to its shade: one is flat, two leave out the light. */
export type Tones = string;

/** The space a shape stays inside of. */
export interface Box {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/**
 * The key a shape gives to the middle of a pixel, or null outside of it. A shape with a box is asked only
 * inside of it, which is what makes a large drawing quick.
 */
export interface Shape {
	(x: number, y: number): string | null;
	box?: Box;
}

/** A shape that stays around some places, by as much as a radius. */
function within(places: ReadonlyArray<Point>, radius: number, shape: Shape): Shape {
	let [columns, rows] = [places.map(([x]) => x), places.map(([, y]) => y)];
	return Object.assign(shape, {
		box: {
			left: Math.min(...columns) - radius,
			top: Math.min(...rows) - radius,
			right: Math.max(...columns) + radius,
			bottom: Math.max(...rows) + radius,
		},
	});
}

/** Whether a shape can have something at a place. */
function covers({ box }: Shape, x: number, y: number): boolean {
	return box === undefined || (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom);
}

/** The key of the last of some shapes that has one at a place. */
function keyOf(shapes: ReadonlyArray<Shape>, x: number, y: number): string | null {
	for (let index = shapes.length - 1; index >= 0; index--) {
		let shape = shapes[index]!;
		let key = covers(shape, x, y) ? shape(x, y) : null;
		if (key !== null) return key;
	}
	return null;
}

/** Where a layer is painted: how its pixels turn into places, and the key of its outline, if it has one. */
export interface Brush {
	placeOf: (column: number, row: number) => Point;
	edge: string | null;
}

/** Paints shapes over rows of keys and, with an edge, the empty pixels that touch them. */
export function paint(
	rows: string[][],
	shapes: ReadonlyArray<Shape>,
	{ edge, placeOf }: Brush,
): void {
	let width = rows[0]!.length;
	let keys = rows.map((_, row) => {
		let [, y] = placeOf(0, row);
		let near = shapes.filter(({ box }) => box === undefined || (y >= box.top && y <= box.bottom));
		if (near.length === 0) return null;
		return Array.from({ length: width }, (_key, column) => keyOf(near, ...placeOf(column, row)));
	});
	for (let [row, target] of rows.entries()) {
		let [above, line, below] = [keys[row - 1], keys[row], keys[row + 1]];
		if (!above && !line && !below) continue;
		for (let column = 0; column < width; column++) {
			let key = line?.[column] ?? null;
			if (key !== null) target[column] = key;
			else if (edge !== null) {
				let touching =
					above?.[column] ?? below?.[column] ?? line?.[column - 1] ?? line?.[column + 1];
				if (touching !== null && touching !== undefined) target[column] = edge;
			}
		}
	}
}

/** The key of a tone by how much a surface turns away from the light, from -1 to 1. */
function toneAt(tones: Tones, away: number): string {
	if (tones.length === 1) return tones;
	if (tones.length === 2) return away > 0.34 ? tones[1]! : tones[0]!;
	if (away > 0.42) return tones[2]!;
	return away < -0.42 ? tones[0]! : tones[1]!;
}

/** A round volume lit from the upper left. */
export function ball(x: number, y: number, width: number, height: number, tones: Tones): Shape {
	return within(
		[
			[x - width, y - height],
			[x + width, y + height],
		],
		0,
		(column, row) => {
			let across = (column - x) / width;
			let down = (row - y) / height;
			if (across * across + down * down > 1) return null;
			return toneAt(tones, across * 0.5 + down * 0.85);
		},
	);
}

/** A limb through its joints, as thick at each end as its radius says. */
export function limb(joints: ReadonlyArray<Point>, from: number, to: number, tones: Tones): Shape {
	let bones = joints.length - 1;
	let radii = joints.map((_, index) => from + ((to - from) * index) / bones);
	return shaped(joints, radii, tones);
}

/**
 * A limb with a thickness of its own at each joint, so an arm swells at its shoulder and its forearm and narrows at
 * its elbow and its wrist.
 */
export function shaped(
	joints: ReadonlyArray<Point>,
	radii: ReadonlyArray<number>,
	tones: Tones,
): Shape {
	let bones = joints.slice(1).map((end, index) => ({
		start: joints[index]!,
		end,
		from: radii[index]!,
		to: radii[index + 1]!,
	}));
	return within(joints, Math.max(...radii), (column, row) => {
		let best: { away: number; depth: number } | null = null;
		for (let { end, from, start, to } of bones) {
			let [dx, dy] = [end[0] - start[0], end[1] - start[1]];
			let length = dx * dx + dy * dy;
			let along = length === 0 ? 0 : ((column - start[0]) * dx + (row - start[1]) * dy) / length;
			let share = Math.min(1, Math.max(0, along));
			let radius = from + (to - from) * share;
			let [x, y] = [column - start[0] - dx * share, row - start[1] - dy * share];
			let depth = radius - Math.hypot(x, y);
			if (depth < 0 || (best !== null && depth <= best.depth)) continue;
			best = { away: (x * 0.6 + y * 0.8) / radius, depth };
		}
		return best === null ? null : toneAt(tones, best.away);
	});
}

/** A smooth line through some places, as the joints of a limb without corners. */
export function curve(places: ReadonlyArray<Point>): Point[] {
	let at = (index: number): Point => places[Math.min(places.length - 1, Math.max(0, index))]!;
	let joints = places.slice(1).flatMap((_, index) => {
		let [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
		let along = (axis: 0 | 1, t: number): number =>
			0.5 *
			(2 * b[axis] +
				(c[axis] - a[axis]) * t +
				(2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
				(3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t);
		return [0, 0.25, 0.5, 0.75].map((t): Point => [along(0, t), along(1, t)]);
	});
	return [...joints, at(places.length - 1)];
}

/** A flat shape by its corners. */
export function flat(corners: ReadonlyArray<Point>, key: string): Shape {
	return within(corners, 0, (column, row) => {
		let isInside = false;
		for (let [index, [x, y]] of corners.entries()) {
			let [px, py] = corners[(index + corners.length - 1) % corners.length]!;
			if (y > row === py > row) continue;
			if (column < ((px - x) * (row - y)) / (py - y) + x) isInside = !isInside;
		}
		return isInside ? key : null;
	});
}

/** The rows of the bitmaps that figures wear, read once. */
const STAMPED = new WeakMap<Bitmap<any, any>, Grid>();

/** A small drawing as rows, where a bitmap names its colors by the keys of the figure that wears it. */
function rowsIn(art: Grid | Bitmap<any, any>): Grid {
	if (!(art instanceof Bitmap)) return art;
	let known = STAMPED.get(art);
	if (known === undefined) {
		known = rowsOf(art, Object.fromEntries(Object.keys(art.colors).map((key) => [key, key])));
		STAMPED.set(art, known);
	}
	return known;
}

/** A small drawing by its upper left corner, in the colors the figure gives to its keys. */
export function pixels(art: Grid | Bitmap<any, any>, x: number, y: number): Shape {
	let grid = rowsIn(art);
	let corners: Point[] = [
		[x, y],
		[x + (grid[0]?.length ?? 0), y + grid.length],
	];
	return within(corners, 0, (column, row) => {
		let key = grid[Math.floor(row - y)]?.[Math.floor(column - x)];
		return key === undefined || key === "." ? null : key;
	});
}

/** A straight piece from a hand outwards: where it starts, its angle in turns of a clock's hand, and its length. */
export function rod(
	[x, y]: Point,
	angle: number,
	from: number,
	to: number,
	width: number,
	tones: Tones,
): Shape {
	let turn = ((angle - 90) * Math.PI) / 180;
	let [dx, dy] = [Math.cos(turn), Math.sin(turn)];
	return limb(
		[
			[x + dx * from, y + dy * from],
			[x + dx * to, y + dy * to],
		],
		width,
		width,
		tones,
	);
}

/** The value of the first case that is true, or the usual one: a pose changes a measure in a few ways at most. */
export function choose<Value>(
	usual: Value,
	...cases: ReadonlyArray<readonly [isTrue: boolean, value: Value]>
): Value {
	return cases.find(([isTrue]) => isTrue)?.[1] ?? usual;
}

/** The place at the end of a straight piece, by its angle in degrees from the top. */
export function reach([x, y]: Point, angle: number, distance: number): Point {
	let turn = ((angle - 90) * Math.PI) / 180;
	return [x + Math.cos(turn) * distance, y + Math.sin(turn) * distance];
}

/** The pixels left free around every figure, where a raised weapon or a leap has room to go. */
export const MARGIN = 6;

/** The pixels left free around a figure with a giant head, which reaches farther than any other pose. */
const GIANT_MARGIN = 25;

/** How many times its size a giant head is. */
export const GIANT = 1.6;

/** The free pixels around a figure, whose head may be giant. */
export function marginOf(isGiant: boolean): number {
	return isGiant ? GIANT_MARGIN : MARGIN;
}

/** Shapes drawn together, and the neck they grow from when they are part of a head. */
interface Layer {
	shapes: ReadonlyArray<Shape>;
	edge: string | null;
	neck: Point | null;
}

/** A figure in progress. Its places count from inside the margin, so negative ones are still drawn. */
export class Figure {
	#layers: Layer[] = [];
	#neck: Point | null = null;

	/** Starts empty. */
	constructor(
		readonly width: number,
		readonly height: number,
	) {}

	/** Draws shapes as one piece, the later over the earlier, with a single outline around them all. */
	draw(...shapes: ReadonlyArray<Shape>): this {
		return this.#add(shapes, "o");
	}

	/** Draws shapes with no outline, for what lies on a surface or shines. */
	mark(...shapes: ReadonlyArray<Shape>): this {
		return this.#add(shapes, null);
	}

	/** Writes a drawing with an outline of its own. */
	stamp(grid: Grid | Bitmap<any, any>, x: number, y: number): this {
		return this.mark(pixels(grid, x, y));
	}

	/** Takes everything drawn inside as the head, which grows from its neck when heads are giant. */
	head(neck: Point, draw: () => void): this {
		this.#neck = neck;
		draw();
		this.#neck = null;
		return this;
	}

	/** Keeps shapes for the grid, with the neck of the head being drawn. */
	#add(shapes: ReadonlyArray<Shape>, edge: string | null): this {
		this.#layers.push({ shapes, edge, neck: this.#neck });
		return this;
	}

	/** The whole drawing with its margin, which is wider for a giant head. */
	grid(isGiant = false): string[] {
		let margin = marginOf(isGiant);
		let keys = Array.from({ length: this.height + margin * 2 }, () =>
			Array.from({ length: this.width + margin * 2 }, () => "."),
		);
		for (let { edge, neck, shapes } of this.#layers) {
			let [neckX, neckY] = neck ?? [0, 0];
			let size = isGiant && neck !== null ? GIANT : 1;
			paint(keys, shapes, {
				edge,
				placeOf: (column, row) => [
					neckX + (column + 0.5 - margin - neckX) / size,
					neckY + (row + 0.5 - margin - neckY) / size,
				],
			});
		}
		return keys.map((row) => row.join(""));
	}
}

/** The colors of a bitmap by the names of its palettes, `default` with every key. */
export type Coats = Readonly<{ default: Palette }> & Readonly<Record<string, PaletteOf<Palette>>>;

/** Each palette worn by itself, so the drawings that share one also share its colors once worked out. */
const WORN = new WeakMap<Palette, Coats>();

/** A palette as the only one of a bitmap. */
export function only(palette: Palette): Coats {
	let known = WORN.get(palette);
	if (known === undefined) {
		known = { default: palette };
		WORN.set(palette, known);
	}
	return known;
}

/**
 * A finished drawing as a bitmap whose colors are named by their keys and whose anchor is the place of its feet.
 * Shapes are worked out over rows first, which takes a third of the time of setting each pixel of a bitmap.
 */
export function dress(grid: Grid, palettes: Coats, [x, y]: Point): Bitmap {
	return Bitmap.parse(grid, { anchor: { x, y }, palettes });
}

/** The rows and columns a drawing takes up. */
function boundsOf(grid: Grid): { left: number; right: number; top: number; bottom: number } {
	let rows = grid.flatMap((row, y) => (/[^.]/.test(row) ? [y] : []));
	let columns = grid.flatMap((row) => {
		let first = row.search(/[^.]/);
		return first === -1
			? []
			: [first, row.length - 1 - Array.from(row).reverse().join("").search(/[^.]/)];
	});
	return {
		left: Math.min(...columns),
		right: Math.max(...columns),
		top: Math.min(...rows),
		bottom: Math.max(...rows),
	};
}

/** How a body ends on the floor: on its side, on its back with its legs up, or flattened where it stood. */
export type Rest = "side" | "back" | "flat";

/** Lays a figure on the floor, around the middle of its frame and over the line of its feet. */
export function lay(grid: Grid, rest: Rest, feet: Point): string[] {
	let { bottom, left, right, top } = boundsOf(grid);
	let body = grid.slice(top, bottom + 1).map((row) => row.slice(left, right + 1));
	if (rest === "side") {
		body = Array.from({ length: body[0]!.length }, (_, x) =>
			Array.from(body, (row) => row[x]!).join(""),
		);
	}
	if (rest === "back") body = [...body].reverse();
	if (rest === "flat") body = body.filter((_, y) => y % 3 !== 1);
	let start = Math.round(feet[0] - body[0]!.length / 2);
	let first = Math.min(grid.length, feet[1] + 1) - body.length;
	return grid.map((row, y) =>
		Array.from(row, (_, x) => body[y - first]?.[x - start] ?? ".").join(""),
	);
}
