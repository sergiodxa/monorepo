/**
 * What the Labyrinth lays in its rooms: the prints of a bull that knew the way, which go from door to door as far
 * as the stairs down, and statues, which are solid and look like whoever may be waiting among them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Room, Side, Vector } from "../../types";
import type { Laying } from "../style";

import { doorAt, isDeep, OPPOSITE, SIDES, STEPS, TILE } from "../../world/geometry";

/**
 * The detail: the pixels between two prints and how far each one is to its side, the share of the rooms with
 * statues, how many there can be and how far apart, and how wide one is.
 */
export const MAZE = {
	stride: 18,
	side: 4,
	chance: 0.65,
	most: 3,
	apart: 56,
	clear: 22,
	solid: 11,
} as const;

/** A print of a hoof, and where it points, in turns of a compass with eight points from the top. */
export interface Print extends Vector {
	turn: number;
}

/** What a room of the labyrinth has. */
export interface Maze {
	/** From where the bull came in to the door it left by. */
	prints: ReadonlyArray<Print>;
	statues: ReadonlyArray<Vector>;
}

/** The tile just inside a door, by its column and row. */
function thresholdOf(tiles: ReadonlyArray<string>, side: Side): readonly [number, number] {
	let { x, y } = doorAt({ tiles }, side);
	let isLying = side === "up" || side === "down";
	let [column, row] = [Math.floor(x / TILE) - (isLying ? 1 : 0), Math.floor(y / TILE)];
	return [column + STEPS[OPPOSITE[side]].x, row + (side === "left" ? -1 : STEPS[OPPOSITE[side]].y)];
}

/** The door of each room that is one step closer to the stairs down. */
export function waysTo(
	rooms: ReadonlyArray<Pick<Room, "doors" | "id">>,
	end: number,
): Map<number, Side> {
	let ways = new Map<number, Side>();
	let reached = new Set([end]);
	for (let id of reached) {
		let room = rooms.find((one) => one.id === id);
		for (let side of SIDES) {
			let next = room?.doors[side];
			if (next === undefined || reached.has(next)) continue;
			reached.add(next);
			ways.set(next, OPPOSITE[side]);
		}
	}
	return ways;
}

/** The shortest line of tiles between two of them, along rows, columns and diagonals that cut no corner. */
function lineOf(
	isOpen: (column: number, row: number) => boolean,
	from: readonly [number, number],
	to: readonly [number, number],
): Vector[] {
	let keyOf = (column: number, row: number): string => `${column} ${row}`;
	let before = new Map<string, readonly [number, number] | null>([[keyOf(...to), null]]);
	let queue: (readonly [number, number])[] = [to];
	for (let tile of queue) {
		let [column, row] = tile;
		if (column === from[0] && row === from[1]) break;
		for (let [x, y] of [
			[0, -1],
			[1, 0],
			[0, 1],
			[-1, 0],
			[1, -1],
			[1, 1],
			[-1, 1],
			[-1, -1],
		] as const) {
			let next = [column + x, row + y] as const;
			let isWide = isOpen(column + x, row) && isOpen(column, row + y);
			if (before.has(keyOf(...next)) || !isOpen(...next) || !isWide) continue;
			before.set(keyOf(...next), tile);
			queue.push(next);
		}
	}
	let line: Vector[] = [];
	let at: readonly [number, number] | null | undefined = from;
	while (at !== null && at !== undefined && before.has(keyOf(...at))) {
		line.push({ x: (at[0] + 0.5) * TILE, y: (at[1] + 0.5) * TILE });
		at = before.get(keyOf(...at));
	}
	return line;
}

/** Sets prints along a line, one foot and then the other, each pointing the way the line goes. */
function printsAlong(line: ReadonlyArray<Vector>): Print[] {
	let prints: Print[] = [];
	let left: number = MAZE.stride / 2;
	for (let [index, to] of line.entries()) {
		let from = line[index - 1];
		if (from === undefined) continue;
		let long = Math.hypot(to.x - from.x, to.y - from.y);
		let way = { x: (to.x - from.x) / long, y: (to.y - from.y) / long };
		let turn = (Math.round((Math.atan2(way.x, -way.y) * 4) / Math.PI) + 8) % 8;
		let far = left;
		for (; far <= long; far += MAZE.stride) {
			let side = prints.length % 2 === 0 ? MAZE.side : -MAZE.side;
			let x = from.x + way.x * far - way.y * side;
			let y = from.y + way.y * far + way.x * side;
			prints.push({ x: Math.round(x), y: Math.round(y), turn });
		}
		left = far - long;
	}
	return prints;
}

/** The door the bull came in by: the one across from the door it left by, or any other. */
function entryOf(doors: Room["doors"], exit: Side): Side | null {
	let others = SIDES.filter((side) => side !== exit && doors[side] !== undefined);
	return others.includes(OPPOSITE[exit]) ? OPPOSITE[exit] : (others[0] ?? null);
}

/** The prints of a room; one with a single door has them from its middle, and the one with the stairs none. */
function layPrints({ end, free, ground, id, rooms, tiles }: Laying): Print[] {
	let exit = waysTo(rooms, end).get(id);
	if (exit === undefined) return [];
	let isOpen = (column: number, row: number): boolean =>
		tiles[row]?.[column] === "." && !isDeep(ground[row]![column]!) && ground[row]![column] !== "^";
	let entry = entryOf(rooms.find((room) => room.id === id)?.doors ?? {}, exit);
	let [across, down] = [tiles[0]!.length / 2, tiles.length / 2];
	let middle = [
		[across - 1, down],
		[across, down],
		[across - 1, down + 1],
		[across, down + 1],
	].find(([column, row]) => isOpen(column!, row!)) as [number, number] | undefined;
	let start = entry === null ? middle : thresholdOf(tiles, entry);
	if (start === undefined) return [];
	return printsAlong(lineOf(isOpen, start, thresholdOf(tiles, exit))).filter(
		({ x, y }) => free[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] === ".",
	);
}

/** Lays the prints of a room and its statues, which leave room to walk all around them. */
export function layMaze(room: Laying, random: SeededRandom): Maze {
	let prints = layPrints(room);
	let { free } = room;
	let isWide = (column: number, row: number): boolean =>
		[-1, 0, 1].every((x) => [-1, 0, 1].every((y) => free[row + y]?.[column + x] === "."));
	let places = free.flatMap((tiles, row) =>
		Array.from(tiles).flatMap((_, column): Vector[] =>
			isWide(column, row) ? [{ x: (column + 0.5) * TILE, y: (row + 0.5) * TILE + 4 }] : [],
		),
	);
	let isAway = (from: ReadonlyArray<Vector>, far: number) => (one: Vector) =>
		from.every((other) => Math.hypot(one.x - other.x, one.y - other.y) >= far);
	places = places.filter(isAway(prints, MAZE.clear));
	let statues: Vector[] = [];
	let count = random.bool(MAZE.chance) ? random.int(1, MAZE.most) : 0;
	while (statues.length < count && places.length > 0) {
		statues.push(random.pick(places));
		places = places.filter(isAway(statues, MAZE.apart));
	}
	return { prints, statues };
}
