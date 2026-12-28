/**
 * The ways through the dug tiles. For each place somebody goes to, it measures how far every tile is from
 * it, and keeps that until the floor changes, so following a way costs a look at four neighbors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tile } from "./types";

/** Pieces nobody walks through. */
const SOLID: ReadonlySet<string> = new Set(["chest", "nest"]);

/** Whether a figure can stand on a tile. */
export function isWalkable(tile: Tile | undefined): boolean {
	return tile?.ground === "floor" && !(tile.piece && SOLID.has(tile.piece.id));
}

/** The tiles that share a side with one, in a fixed order. */
export function neighborsOf(index: number, width: number, height: number): number[] {
	let x = index % width;
	let found: number[] = [];
	if (x < width - 1) found.push(index + 1);
	if (index + width < width * height) found.push(index + width);
	if (x > 0) found.push(index - 1);
	if (index >= width) found.push(index - width);
	return found;
}

/** Distances to every goal in use. */
export class Paths {
	readonly #tiles: readonly Tile[];
	readonly #width: number;
	#neighbors: readonly number[][] = [];
	/** The other side of each tile with stairs. */
	#stairs = new Map<number, number>();
	#fields = new Map<number, Int16Array>();

	constructor(tiles: readonly Tile[], width: number) {
		this.#tiles = tiles;
		this.#width = width;
		this.grow([]);
	}

	/** Takes in the tiles added to the grid, and the pairs of tiles that stairs join. */
	grow(stairs: ReadonlyArray<readonly [number, number]>): void {
		let height = this.#tiles.length / this.#width;
		this.#neighbors = this.#tiles.map((_, index) => neighborsOf(index, this.#width, height));
		this.#stairs = new Map(stairs.flatMap(([a, b]) => [[a, b] as const, [b, a] as const]));
		this.refresh();
	}

	/** Forgets every distance. Call it whenever a tile or a solid piece changes. */
	refresh(): void {
		this.#fields.clear();
	}

	/** Whether going from one tile to the next is taking stairs, which join tiles far apart. */
	isStairs(from: number, to: number): boolean {
		return this.#stairs.get(from) === to;
	}

	/** The tiles one leads to: those beside it, and the other side of its stairs. */
	from(index: number): readonly number[] {
		let beside = this.beside(index);
		let across = this.#stairs.get(index);
		return across === undefined ? beside : [...beside, across];
	}

	/** The tiles beside one on its own floor. */
	beside(index: number): readonly number[] {
		return this.#neighbors[index] ?? [];
	}

	/**
	 * Steps from every tile to a goal, or -1 where there is no way. A solid piece has a distance too, the
	 * one to stand on its place, but no way goes through it.
	 */
	to(goal: number): Int16Array {
		let known = this.#fields.get(goal);
		if (known) return known;
		let field = this.measure(goal);
		this.#fields.set(goal, field);
		return field;
	}

	/** Steps between two tiles, or infinity where there is no way. */
	between(from: number, goal: number): number {
		let steps = this.to(goal)[from] ?? -1;
		return steps < 0 ? Number.POSITIVE_INFINITY : steps;
	}

	/** The tiles one leads to that are a step closer to a goal and can be walked on. */
	closer(here: number, goal: number): number[] {
		let field = this.to(goal);
		let left = field[here] ?? -1;
		if (left <= 0) return [];
		return this.from(here).filter(
			(beside) => field[beside] === left - 1 && isWalkable(this.#tiles[beside]),
		);
	}

	/** Measures a goal as if `closed` were rock, which tells what closing a tile would cut off. */
	measure(goal: number, closed = -1): Int16Array {
		let field = new Int16Array(this.#tiles.length).fill(-1);
		let queue = [goal];
		field[goal] = 0;
		for (let index of queue) {
			let next = (field[index] ?? 0) + 1;
			for (let beside of this.from(index)) {
				let tile = this.#tiles[beside];
				if (field[beside] !== -1 || beside === closed || tile?.ground !== "floor") continue;
				field[beside] = next;
				if (isWalkable(tile)) queue.push(beside);
			}
		}
		return field;
	}
}
