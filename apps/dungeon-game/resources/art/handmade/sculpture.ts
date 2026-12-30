/**
 * How the large things of the rooms made by hand are drawn: one solid shape over another, each with its outline and
 * six tones of its material under the same light from above, so all of them look cut from the same world.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import type { Grid, Palette } from "../sprite";

import { grain, Sketch, TILE } from "../sketch";

/** The six colors of a material, from its darkest to its lightest. */
export type Material = readonly [string, string, string, string, string, string];

/** The pixels a shape can have, from its upper left corner to its lower right one. */
interface Box {
	from: Vector;
	to: Vector;
}

/** The light on each point of a shape, from 0 to 1, or null outside of it. */
export interface Relief {
	(x: number, y: number): number | null;
	/** Where all of it is, so a small shape costs little on a large drawing; missing in one that may be anywhere. */
	box?: Box | undefined;
}

/** A shape that knows where it is. */
export function boxed(
	relief: (x: number, y: number) => number | null,
	box: Box | undefined,
): Relief {
	return Object.assign((x: number, y: number) => relief(x, y), { box });
}

/** The box around some points, with some space on every side. */
export function around(points: ReadonlyArray<Vector>, across = 0, down = across): Box {
	let [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
	return {
		from: { x: Math.min(...xs) - across, y: Math.min(...ys) - down },
		to: { x: Math.max(...xs) + across, y: Math.max(...ys) + down },
	};
}

/** The outline of every shape and the shadow they leave on the floor. */
const SHARED: Palette = { 0: "#14111d", S: "#0a0818a6" };

/** The first key of a material, out of the way of the ones the shared colors have. */
const FIRST_KEY = 0x100;

/** Where the light comes from: above, a little to the left and from the side of whoever looks. */
const LIGHT = { x: -0.32, y: -0.6, z: 0.62, around: 0.14 } as const;

/** The light on a point of a rounded surface, by how far it leans across and down, each from -1 to 1. */
export function lightOn(across: number, down: number): number {
	let front = Math.sqrt(Math.max(0, 1 - across * across - down * down));
	return LIGHT.around + across * LIGHT.x + down * LIGHT.y + front * LIGHT.z;
}

/** An ellipse seen as a ball. */
export function ball(at: Vector, wide: number, high = wide): Relief {
	return boxed(
		(x, y) => {
			let [across, down] = [(x - at.x) / wide, (y - at.y) / high];
			return across * across + down * down >= 1 ? null : lightOn(across, down);
		},
		around([at], wide, high),
	);
}

/** A flat ellipse with the same light all over it. */
export function disc(at: Vector, wide: number, high: number, light: number): Relief {
	return boxed(
		(x, y) => (((x - at.x) / wide) ** 2 + ((y - at.y) / high) ** 2 >= 1 ? null : light),
		around([at], wide, high),
	);
}

/** A round bar from one point to another, as thick at each end as told. */
export function rod(from: Vector, to: Vector, thick: number, end = thick): Relief {
	let [wide, high] = [to.x - from.x, to.y - from.y];
	let length = Math.hypot(wide, high);
	return boxed(
		(x, y) => {
			let along = ((x - from.x) * wide + (y - from.y) * high) / (length * length);
			if (along < 0 || along > 1) return null;
			let radius = thick + (end - thick) * along;
			let off = ((y - from.y) * wide - (x - from.x) * high) / length / radius;
			return Math.abs(off) >= 1 ? null : lightOn((-high / length) * off, (wide / length) * off);
		},
		around([from, to], Math.max(thick, end)),
	);
}

/** A flat shape with corners, lit the same all over or by a rule for each point. */
export function plate(corners: ReadonlyArray<Vector>, light: number | Relief): Relief {
	return boxed((x, y) => {
		let isInside = false;
		for (let [index, one] of corners.entries()) {
			let other = corners[(index + 1) % corners.length]!;
			let isCrossed = one.y > y !== other.y > y;
			if (isCrossed && x < ((other.x - one.x) * (y - one.y)) / (other.y - one.y) + one.x) {
				isInside = !isInside;
			}
		}
		if (!isInside) return null;
		return typeof light === "number" ? light : light(x, y);
	}, around(corners));
}

/** A rectangle, lit the same all over or by a rule for each point. */
export function panel(
	{ x: left, y: top }: Vector,
	width: number,
	height: number,
	light: number | Relief,
): Relief {
	return boxed(
		(x, y) => {
			if (x < left || y < top || x >= left + width || y >= top + height) return null;
			return typeof light === "number" ? light : light(x - left, y - top);
		},
		around([
			{ x: left, y: top },
			{ x: left + width, y: top + height },
		]),
	);
}

/** A shape turned around a point, in degrees. */
export function turned(relief: Relief, pivot: Vector, degrees: number): Relief {
	let [sine, cosine] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
	let turn = (x: number, y: number, side: 1 | -1): Vector => {
		let [across, down] = [x - pivot.x, y - pivot.y];
		return {
			x: pivot.x + across * cosine - down * sine * side,
			y: pivot.y + across * sine * side + down * cosine,
		};
	};
	let { box } = relief;
	let corners = box && [
		turn(box.from.x, box.from.y, 1),
		turn(box.to.x, box.from.y, 1),
		turn(box.from.x, box.to.y, 1),
		turn(box.to.x, box.to.y, 1),
	];
	return boxed(
		(x, y) => {
			let from = turn(x, y, -1);
			return relief(from.x, from.y);
		},
		corners && around(corners),
	);
}

/** A shape with a rule that changes the light on some of its points. */
export function worked(
	relief: Relief,
	change: (x: number, y: number, light: number) => number,
): Relief {
	return boxed((x, y) => {
		let light = relief(x, y);
		return light === null ? null : change(x, y, light);
	}, relief.box);
}

/** Whether a point is on one of the thin cracks that run down a stone. */
export function isCracked(x: number, y: number, salt: number, every = 47): boolean {
	let cell = Math.floor(x / every);
	if (grain(cell, 5, salt) < 0.35) return false;
	let start = cell * every + grain(cell, 1, salt) * every * 0.7 + 4;
	let bend = Math.sin(y * 0.24 + cell * 2.1) * 4 + (grain(cell, y >> 2, salt) - 0.5) * 4;
	let from = grain(cell, 2, salt) * 60;
	return y > from && y < from + 44 && Math.abs(x - start - bend) < 0.9;
}

/** A drawing of a few tiles made of shapes, each one over the ones before. */
export class Sculpture {
	#keys: string[][];
	#names: ReadonlyArray<string>;
	/** The colors of its keys. */
	readonly palette: Palette;

	/** Starts empty, of a size in tiles and with the materials its shapes are made of. */
	constructor(
		readonly columns: number,
		readonly rows: number,
		materials: Readonly<Record<string, Material>>,
	) {
		this.#keys = Array.from({ length: rows * TILE }, () => Array(columns * TILE).fill("."));
		this.#names = Object.keys(materials);
		let colors = Object.values(materials).flat();
		this.palette = {
			...SHARED,
			...Object.fromEntries(
				colors.map((paint, at) => [String.fromCharCode(FIRST_KEY + at), paint]),
			),
		};
	}

	/** Puts a shape of a material over what is there, with its outline unless it is a mark on another. */
	add(material: string, relief: Relief, hasOutline = true): this {
		let first = FIRST_KEY + this.#names.indexOf(material) * 6;
		return this.#each(relief, (light, x, y) => {
			let isEdge =
				hasOutline &&
				[relief(x - 1, y), relief(x + 1, y), relief(x, y - 1), relief(x, y + 1)].includes(null);
			let ragged = light * 6 + (grain(x >> 1, y >> 1, 77) - 0.5) * 0.4;
			let tone = Math.min(5, Math.max(0, Math.floor(ragged)));
			return isEdge ? "0" : String.fromCharCode(first + tone);
		});
	}

	/** Leaves the shadow of a shape on the floor, only where nothing is drawn yet. */
	shade(relief: Relief): this {
		return this.#each(relief, (_, x, y) => (this.#keys[y]![x] === "." ? "S" : this.#keys[y]![x]!));
	}

	/** Writes the key of each pixel a shape has. */
	#each(relief: Relief, pick: (light: number, x: number, y: number) => string): this {
		let { from, to } = relief.box ?? { from: { x: 0, y: 0 }, to: { x: Infinity, y: Infinity } };
		let right = Math.min(this.columns * TILE - 1, Math.ceil(to.x));
		let bottom = Math.min(this.rows * TILE - 1, Math.ceil(to.y));
		for (let y = Math.max(0, Math.floor(from.y)); y <= bottom; y++) {
			for (let x = Math.max(0, Math.floor(from.x)); x <= right; x++) {
				let light = relief(x, y);
				if (light !== null) this.#keys[y]![x] = pick(light, x, y);
			}
		}
		return this;
	}

	/** Its tiles by their column and row, the empty ones too, so whoever lays it needs only its size. */
	cut(name: string): Record<string, Grid> {
		let sketch = new Sketch(this.rows * TILE, this.columns * TILE);
		let tiles = sketch.each((x, y) => this.#keys[y]![x]!).cut(name);
		let empty = Array.from({ length: TILE }, () => ".".repeat(TILE));
		for (let row = 0; row < this.rows; row++) {
			for (let column = 0; column < this.columns; column++) {
				tiles[`${name}-${column}-${row}`] ??= empty;
			}
		}
		return tiles;
	}
}
