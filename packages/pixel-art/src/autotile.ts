/**
 * Tiles that join their neighbors, such as water with its shores: it draws one tile for each way a
 * place can meet the ones around it, and answers which one goes at each place of a map. The map
 * stays with whoever has it, which says what joins through a function.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "./bitmap.js";

/** The places around one, clockwise from the top; a place's bit in an `id` is its position here. */
const AROUND = [
	["top", 0, -1],
	["topRight", 1, -1],
	["right", 1, 0],
	["bottomRight", 1, 1],
	["bottom", 0, 1],
	["bottomLeft", -1, 1],
	["left", -1, 0],
	["topLeft", -1, -1],
] as const;

/** The quarters of a tile, with the neighbors that decide what each one shows. */
const QUARTERS = [
	{ side: "left", end: "top", corner: "topLeft", column: 0, row: 0 },
	{ side: "right", end: "top", corner: "topRight", column: 2, row: 0 },
	{ side: "left", end: "bottom", corner: "bottomLeft", column: 0, row: 2 },
	{ side: "right", end: "bottom", corner: "bottomRight", column: 2, row: 2 },
] as const;

/**
 * The bits that change how a tile looks. A corner only shows between two sides that join, and never
 * in a tile that has no drawing for it.
 */
function visible(bits: number, corners: boolean): number {
	let has = (bit: number) => (bits & (1 << (bit % 8))) !== 0;
	let seen = 0;
	for (let bit = 0; bit < AROUND.length; bit++) {
		let isSide = bit % 2 === 0;
		if (has(bit) && (isSide || (corners && has(bit - 1) && has(bit + 1)))) seen |= 1 << bit;
	}
	return seen;
}

/** Every shape by its id, made once so the same one is always the same object. */
const SHAPES: ReadonlyMap<number, Autotile.Shape> = new Map(
	Array.from({ length: 256 }, (_, bits) => bits)
		.filter((bits) => visible(bits, true) === bits)
		.map((id) => {
			let joined = AROUND.map(([name], bit) => [name, (id & (1 << bit)) !== 0]);
			return [id, Object.freeze({ id, ...Object.fromEntries(joined) }) as Autotile.Shape];
		}),
);

/** The shapes that tell no corner apart, then all of them. */
const PLAIN = Object.freeze([...SHAPES.values()].filter(({ id }) => visible(id, false) === id));
const WHOLE = Object.freeze([...SHAPES.values()]);

/**
 * One tile for each way a place joins its neighbors.
 *
 * @template Color - The color names of its tiles
 * @template Name - The names of their palettes
 * @example let water = Autotile.from(lake, { inner });
 * water.tileAt(column, row, (x, y) => map[y]?.[x] === "~")
 */
export class Autotile<Color extends string = string, Name extends string = string> {
	readonly width: number;
	readonly height: number;
	/** Whether it has tiles for the corners between two sides that join. */
	readonly corners: boolean;
	#tiles: ReadonlyMap<Autotile.Shape, Bitmap<Color, Name>>;

	/**
	 * Asks for the tile of every shape: 16 by their sides, or 47 with `corners`. The tiles are
	 * copied. Throws a `RangeError` for tiles of different sizes.
	 *
	 * @example new Autotile((shape) => drawShore(shape), { corners: true })
	 */
	constructor(
		draw: (shape: Autotile.Shape) => Bitmap<Color, Name>,
		{ corners = false }: Autotile.Options = {},
	) {
		let tiles = Autotile.shapes({ corners }).map((shape) => [shape, draw(shape).clone()] as const);
		let [, first] = tiles[0] as (typeof tiles)[number];
		for (let [{ id }, tile] of tiles) {
			if (tile.width !== first.width || tile.height !== first.height)
				throw new RangeError(
					`Tile ${id} is ${tile.width}×${tile.height}, and the first is ${first.width}×${first.height}`,
				);
			Object.freeze(tile);
		}
		this.width = first.width;
		this.height = first.height;
		this.corners = corners;
		this.#tiles = new Map(tiles);
	}

	/**
	 * Cuts every tile from one drawing of three by three tiles: the whole patch, with its four
	 * corners, its four sides and its middle. `inner` is one more tile, with what shows in each of its
	 * corners where two sides join and the corner between them does not. The drawings meet halfway
	 * across each tile. Throws a `RangeError` for sizes that do not match.
	 */
	static from<Color extends string, Name extends string>(
		patch: Bitmap<Color, Name>,
		{ inner }: { inner?: Bitmap<Color, any> } = {},
	): Autotile<Color, Name> {
		let width = patch.width / 3;
		let height = patch.height / 3;
		if (!Number.isInteger(width) || !Number.isInteger(height))
			throw new RangeError(
				`A patch is three tiles wide and tall, got ${patch.width}×${patch.height} pixels`,
			);
		if (inner !== undefined && (inner.width !== width || inner.height !== height))
			throw new RangeError(
				`inner must be a tile of ${width}×${height}, got ${inner.width}×${inner.height}`,
			);
		let { colors, palettes } = patch;
		let cells = patch.tiles({ width, height });
		let half = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
		let draw = (shape: Autotile.Shape) => {
			let tile = new Bitmap<Color, Name>({ width, height, palettes }).recolor(colors);
			for (let { column, corner, end, row, side } of QUARTERS) {
				let isInner = shape[side] && shape[end] && !shape[corner];
				let source: Bitmap<Color, any> | undefined =
					isInner && inner !== undefined
						? inner
						: cells[shape[end] ? 1 : row]?.[shape[side] ? 1 : column];
				let x = column === 0 ? 0 : half.x;
				let y = row === 0 ? 0 : half.y;
				let size = {
					width: column === 0 ? half.x : width - half.x,
					height: row === 0 ? half.y : height - half.y,
				};
				if (source === undefined || size.width === 0 || size.height === 0) continue;
				let quarter = source.crop({ x, y, ...size });
				tile.stamp(quarter, x + quarter.anchor.x, y + quarter.anchor.y);
			}
			return tile;
		};
		return new Autotile(draw, { corners: inner !== undefined });
	}

	/** Every shape there is a tile for: 16 by their sides, or 47 with `corners`. */
	static shapes({ corners = false }: Autotile.Options = {}): ReadonlyArray<Autotile.Shape> {
		return corners ? WHOLE : PLAIN;
	}

	/**
	 * The shape of a place, for whoever keeps tiles of their own. The same shape is always the same
	 * object. `joins` is asked about places outside the map too, and answers what goes on past it.
	 */
	static shapeAt(
		column: number,
		row: number,
		joins: Autotile.Joins,
		{ corners = false }: Autotile.Options = {},
	): Autotile.Shape {
		let bits = 0;
		for (let [bit, [, x, y]] of AROUND.entries())
			if ((corners || bit % 2 === 0) && joins(column + x, row + y)) bits |= 1 << bit;
		return SHAPES.get(visible(bits, corners)) as Autotile.Shape;
	}

	/**
	 * The tile for a place of a map. `joins` says whether another place joins with it, and is asked
	 * about places outside the map too. The same shape always answers the same read-only bitmap.
	 *
	 * @example water.tileAt(3, 4, (x, y) => map[y]?.[x] === "~")
	 */
	tileAt(column: number, row: number, joins: Autotile.Joins): Bitmap<Color, Name> {
		return this.tile(Autotile.shapeAt(column, row, joins, this));
	}

	/** The tile of a shape. Corners it has no drawing for are left out. */
	tile({ id }: Autotile.Shape): Bitmap<Color, Name> {
		let shape = SHAPES.get(visible(id, this.corners)) as Autotile.Shape;
		return this.#tiles.get(shape) as Bitmap<Color, Name>;
	}

	/** Each shape with its tile, which is how a `Sheet` takes them all. */
	[Symbol.iterator](): IterableIterator<[Autotile.Shape, Bitmap<Color, Name>]> {
		return this.#tiles.entries() as IterableIterator<[Autotile.Shape, Bitmap<Color, Name>]>;
	}

	/** Every tile through a change, such as another palette. Each comes as a copy to draw on. */
	map(
		change: (tile: Bitmap<Color, Name>, shape: Autotile.Shape) => Bitmap<Color, Name>,
	): Autotile<Color, Name> {
		return new Autotile((shape) => change(this.tile(shape).clone(), shape), this);
	}
}

/** The types {@link Autotile} takes and answers. */
export namespace Autotile {
	/** Which kinds of tiles there are. */
	export interface Options {
		/**
		 * Tells apart the corners between two sides that join, which takes 47 tiles in place of 16.
		 *
		 * @default false
		 */
		corners?: boolean;
	}

	/** Whether the place at a column and a row joins with the one being drawn. */
	export type Joins = (column: number, row: number) => boolean;

	/**
	 * How a place meets the ones around it: `true` toward each one it joins. A corner is `true` only
	 * when both sides next to it are.
	 */
	export interface Shape {
		/** A number for each shape, from 0 for a place on its own to 255 for one surrounded. */
		readonly id: number;
		readonly top: boolean;
		readonly topRight: boolean;
		readonly right: boolean;
		readonly bottomRight: boolean;
		readonly bottom: boolean;
		readonly bottomLeft: boolean;
		readonly left: boolean;
		readonly topLeft: boolean;
	}
}
