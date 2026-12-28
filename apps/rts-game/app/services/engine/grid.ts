/**
 * The ground of a match: what each tile is, what stands on it, and the ways across. A way is a field of
 * distances to one goal that every unit going there shares, grown only as far as somebody asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ONE, tileOf } from "./math";

/** A distance no unit can cover. */
export const UNREACHABLE = 0x3fffffff;

/** The cost of a step to a side and across a corner, close to 1 and the root of 2. */
const STRAIGHT = 5;
const DIAGONAL = 7;

/** One more bucket than the longest step, so each distance has a bucket of its own while it waits. */
const BUCKETS = 8;

/** How many fields stay; the oldest goes first. */
const KEPT = 160;

/** What a tile keeps in `solid` when it stops everybody; the number of a side lets only that side by. */
export const CLOSED = 255;

/** Who walks: what it moves over, and its side, which the gates of others stop. */
export interface Walker {
	layer: string;
	side: number;
}

/** A rectangle of tiles. */
export interface Footprint {
	left: number;
	top: number;
	width: number;
	height: number;
}

/** The eight neighbours of a tile, straight ones first. */
const STEPS: ReadonlyArray<readonly [number, number]> = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1],
	[1, 1],
	[-1, 1],
	[-1, -1],
	[1, -1],
];

/** The distances to one goal, settled outwards from it. */
export class Field {
	#distance: Int32Array;
	#isSettled: Uint8Array;
	#buckets: number[][] = Array.from({ length: BUCKETS }, () => []);
	#reached = 0;
	#waiting = 0;

	constructor(
		private readonly grid: Grid,
		private readonly walker: Walker,
		goals: ReadonlyArray<number>,
	) {
		this.#distance = new Int32Array(grid.width * grid.height).fill(UNREACHABLE);
		this.#isSettled = new Uint8Array(grid.width * grid.height);
		for (let goal of goals) this.#offer(goal, 0);
	}

	/** How far a tile is from the goal. The answer is the same whatever was asked before. */
	distanceAt(tile: number): number {
		while (this.#isSettled[tile] === 0 && this.#waiting > 0) this.#advance();
		return this.#isSettled[tile] === 1 ? this.#distance[tile]! : UNREACHABLE;
	}

	/** The neighbour closest to the goal, or the tile itself at the goal. */
	next(tile: number): number {
		let best = tile;
		let nearest = this.distanceAt(tile);
		if (nearest === UNREACHABLE) return tile;
		let x = tile % this.grid.width;
		let y = Math.floor(tile / this.grid.width);
		for (let [dx, dy] of STEPS) {
			if (!this.grid.canStep(this.walker, x, y, dx, dy)) continue;
			let other = (y + dy) * this.grid.width + x + dx;
			if (this.#isSettled[other] === 0 || this.#distance[other]! >= nearest) continue;
			nearest = this.#distance[other]!;
			best = other;
		}
		return best;
	}

	#offer(tile: number, distance: number): void {
		if (distance >= this.#distance[tile]!) return;
		this.#distance[tile] = distance;
		this.#buckets[distance % BUCKETS]!.push(tile);
		this.#waiting += 1;
	}

	#advance(): void {
		let bucket = this.#buckets[this.#reached % BUCKETS]!;
		let tile = bucket.pop();
		if (tile === undefined) {
			this.#reached += 1;
			return;
		}
		this.#waiting -= 1;
		if (this.#isSettled[tile] === 1 || this.#distance[tile] !== this.#reached) return;
		this.#isSettled[tile] = 1;
		let { width } = this.grid;
		let x = tile % width;
		let y = Math.floor(tile / width);
		for (let [index, [dx, dy]] of STEPS.entries()) {
			/** Walked from the goal outwards, so the step is checked the way a unit takes it. */
			let from = [x + dx, y + dy] as const;
			if (!this.grid.isOpen(this.walker, from[0], from[1])) continue;
			if (index > 3 && !this.grid.isCornerOpen(this.walker, x, y, dx, dy)) continue;
			let cost = index > 3 ? DIAGONAL : STRAIGHT;
			this.#offer(from[1] * width + from[0], this.#reached + cost);
		}
	}
}

/** The tiles of a match and what moves over each. */
export class Grid {
	/** The entity whose ground each tile is, 0 when free. */
	readonly occupant: Int32Array;
	/** Who may walk over each tile: everybody at 0, nobody at `CLOSED`, or one side. */
	readonly solid: Uint8Array;
	#fields = new Map<string, Field>();
	#regions = new Map<string, Int32Array>();
	/** How many tiles let each side by; one without any shares its ways with the rest. */
	#gates = new Map<number, number>();

	constructor(
		readonly width: number,
		readonly height: number,
		/** The kind of ground of each tile, as its place in `open`. */
		readonly terrain: Uint8Array,
		/** For each layer, whether each kind of ground lets it through. */
		private readonly open: ReadonlyMap<string, ReadonlyArray<boolean>>,
	) {
		this.occupant = new Int32Array(width * height);
		this.solid = new Uint8Array(width * height);
	}

	/** Whether a tile is on the map. */
	has(x: number, y: number): boolean {
		return x >= 0 && y >= 0 && x < this.width && y < this.height;
	}

	/** Whether a layer minds the ground at all; one no terrain names flies over everything. */
	isFree(layer: string): boolean {
		return !this.open.has(layer);
	}

	/** Whether a unit of a layer can be on a tile. */
	isOpen(walker: Walker, x: number, y: number): boolean {
		if (!this.has(x, y)) return false;
		let kinds = this.open.get(walker.layer);
		if (kinds === undefined) return true;
		let tile = y * this.width + x;
		let solid = this.solid[tile]!;
		return (solid === 0 || solid === walker.side) && kinds[this.terrain[tile]!] === true;
	}

	/** Whether the two tiles beside a diagonal step are open, so nobody squeezes between corners. */
	isCornerOpen(walker: Walker, x: number, y: number, dx: number, dy: number): boolean {
		return this.isOpen(walker, x + dx, y) && this.isOpen(walker, x, y + dy);
	}

	/** Whether a unit can go from a tile to a neighbour. */
	canStep(walker: Walker, x: number, y: number, dx: number, dy: number): boolean {
		if (!this.isOpen(walker, x + dx, y + dy)) return false;
		return dx === 0 || dy === 0 || this.isCornerOpen(walker, x, y, dx, dy);
	}

	/** Takes or frees the tiles of an entity, saying who may walk over them. */
	mark(id: number, footprint: Footprint, solid: number): void {
		for (let tile of this.tilesOf(footprint)) {
			this.#count(this.solid[tile]!, -1);
			this.#count(solid, 1);
			this.occupant[tile] = id;
			this.solid[tile] = solid;
		}
		this.#fields.clear();
		this.#regions.clear();
	}

	/** The tiles of a rectangle that are on the map, by their place in the lists of the grid. */
	tilesOf({ height, left, top, width }: Footprint): number[] {
		let tiles: number[] = [];
		for (let y = top; y < top + height; y++) {
			for (let x = left; x < left + width; x++) {
				if (this.has(x, y)) tiles.push(y * this.width + x);
			}
		}
		return tiles;
	}

	/** The distances to a rectangle of tiles, whose own tiles count as reached even when solid. */
	field(walker: Walker, footprint: Footprint): Field {
		let { height, left, top, width } = footprint;
		let key = `${this.#keyOf(walker)}/${left}/${top}/${width}/${height}`;
		let known = this.#fields.get(key);
		if (known !== undefined) return known;
		let field = new Field(this, walker, this.tilesOf(footprint));
		if (this.#fields.size >= KEPT) this.#fields.delete(this.#fields.keys().next().value!);
		this.#fields.set(key, field);
		return field;
	}

	/** Which connected part of the map a tile is in; 0 when closed. */
	regionAt(walker: Walker, x: number, y: number): number {
		if (this.isFree(walker.layer)) return 1;
		if (!this.has(x, y)) return 0;
		let key = this.#keyOf(walker);
		let regions = this.#regions.get(key);
		if (regions === undefined) {
			regions = this.#split(walker);
			this.#regions.set(key, regions);
		}
		return regions[y * this.width + x]!;
	}

	/** How many tiles the connected part of the map a tile is in has; 0 when closed. */
	sizeAt(walker: Walker, x: number, y: number): number {
		let region = this.regionAt(walker, x, y);
		if (region === 0 || this.isFree(walker.layer)) return 0;
		let regions = this.#regions.get(this.#keyOf(walker))!;
		return regions.reduce((size, other) => (other === region ? size + 1 : size), 0);
	}

	/** Whether a unit in a region can stand beside a rectangle of tiles, or on it. */
	touches(walker: Walker, region: number, { height, left, top, width }: Footprint): boolean {
		for (let y = top - 1; y <= top + height; y++) {
			for (let x = left - 1; x <= left + width; x++) {
				if (this.regionAt(walker, x, y) === region) return true;
			}
		}
		return false;
	}

	/** The open tile nearest to another, in a region when one is given; null on a map without any. */
	nearest(walker: Walker, x: number, y: number, region = 0): { x: number; y: number } | null {
		for (let ring = 0; ring < this.width + this.height; ring++) {
			let best: { x: number; y: number } | null = null;
			let closest = Infinity;
			for (let [tx, ty] of ringOf(x, y, ring)) {
				if (!this.isOpen(walker, tx, ty)) continue;
				if (region !== 0 && this.regionAt(walker, tx, ty) !== region) continue;
				let distance = (tx - x) ** 2 + (ty - y) ** 2;
				if (distance >= closest) continue;
				closest = distance;
				best = { x: tx, y: ty };
			}
			if (best !== null) return best;
		}
		return null;
	}

	/** Whether a unit can go straight between two places, looked at every quarter of a tile. */
	isClear(walker: Walker, from: { x: number; y: number }, to: { x: number; y: number }): boolean {
		if (this.isFree(walker.layer)) return true;
		let dx = to.x - from.x;
		let dy = to.y - from.y;
		let steps = Math.ceil((Math.max(Math.abs(dx), Math.abs(dy)) * 4) / ONE);
		for (let step = 1; step <= steps; step++) {
			let x = from.x + Math.trunc((dx * step) / steps);
			let y = from.y + Math.trunc((dy * step) / steps);
			for (let margin of [-ONE / 4, ONE / 4]) {
				if (!this.isOpen(walker, tileOf(x + margin), tileOf(y))) return false;
				if (!this.isOpen(walker, tileOf(x), tileOf(y + margin))) return false;
			}
		}
		return true;
	}

	#count(solid: number, change: 1 | -1): void {
		if (solid === 0 || solid === CLOSED) return;
		this.#gates.set(solid, (this.#gates.get(solid) ?? 0) + change);
	}

	/** Those who can be on the same tiles have the same key. */
	#keyOf({ layer, side }: Walker): string {
		return `${layer}/${(this.#gates.get(side) ?? 0) > 0 ? side : 0}`;
	}

	#split(walker: Walker): Int32Array {
		let regions = new Int32Array(this.width * this.height);
		let count = 0;
		for (let start = 0; start < regions.length; start++) {
			let isNew = regions[start] === 0;
			if (!isNew || !this.isOpen(walker, start % this.width, Math.floor(start / this.width)))
				continue;
			count += 1;
			regions[start] = count;
			let waiting = [start];
			for (let tile = waiting.pop(); tile !== undefined; tile = waiting.pop()) {
				let x = tile % this.width;
				let y = Math.floor(tile / this.width);
				for (let [dx, dy] of STEPS.slice(0, 4)) {
					let other = (y + dy) * this.width + x + dx;
					if (!this.isOpen(walker, x + dx, y + dy) || regions[other] !== 0) continue;
					regions[other] = count;
					waiting.push(other);
				}
			}
		}
		return regions;
	}
}

/**
 * The tiles at a distance from another, as the border of a square around it.
 * @yields The column and the row of each tile.
 */
export function* ringOf(x: number, y: number, ring: number): Generator<[number, number]> {
	if (ring === 0) {
		yield [x, y];
		return;
	}
	for (let step = -ring; step < ring; step++) {
		yield [x + step, y - ring];
		yield [x + ring, y + step];
		yield [x - step, y + ring];
		yield [x - ring, y - step];
	}
}
