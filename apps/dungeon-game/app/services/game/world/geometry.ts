/**
 * The measures of a room: its tiles, its doors, what is solid in it and where its stairs stand. Every
 * other part of the game that walks, draws or fills a room reads them from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Room, Side, Vector } from "../types";

import { isGuardian } from "../foes/guardian";
import { isBeaten } from "../foes/state";

import type { RoomWorld } from "./types";

/** The side of a tile, in pixels. */
export const TILE = 16;

/** A room's size in tiles: exactly one screen. */
export const ROOM = { columns: 20, rows: 12 } as const;

/** A room's size in pixels. */
export const SCREEN = { width: ROOM.columns * TILE, height: ROOM.rows * TILE } as const;

/** The step each side takes on the floor's grid. */
export const STEPS: Readonly<Record<Side, Vector>> = {
	up: { x: 0, y: -1 },
	down: { x: 0, y: 1 },
	left: { x: -1, y: 0 },
	right: { x: 1, y: 0 },
};

/** The side a door is entered from on the other room. */
export const OPPOSITE: Readonly<Record<Side, Side>> = {
	up: "down",
	down: "up",
	left: "right",
	right: "left",
};

/** The sides in the order the generator tries them, which keeps a seed's floor stable. */
export const SIDES: ReadonlyArray<Side> = ["up", "right", "down", "left"];

/** The tiles each door opens in the walls. */
const DOORWAYS: Readonly<Record<Side, ReadonlyArray<readonly [column: number, row: number]>>> = {
	up: [
		[9, 0],
		[10, 0],
		[9, 1],
		[10, 1],
		[9, 2],
		[10, 2],
	],
	down: [
		[9, 11],
		[10, 11],
	],
	left: [
		[0, 6],
		[0, 7],
	],
	right: [
		[19, 6],
		[19, 7],
	],
};

/** The tiles of a room: walls all around, the interior, and an opening for each door. */
export function buildTiles(interior: ReadonlyArray<string>, doors: Room["doors"]): string[] {
	let wall = "#".repeat(ROOM.columns);
	let rows = [wall, wall, wall, ...interior.map((row) => `#${row}#`), wall];
	let tiles = rows.map((row) => row.split(""));
	for (let side of SIDES) {
		if (doors[side] === undefined) continue;
		for (let [column, row] of DOORWAYS[side]) tiles[row]![column] = ".";
	}
	return tiles.map((row) => row.join(""));
}

/** A room's size in tiles: a screen, or more in the town. */
export function sizeOf(room: Room): { columns: number; rows: number } {
	return { columns: room.tiles[0]!.length, rows: room.tiles.length };
}

/** A room that may be one of the dungeon, with a world, or any other. */
export type MaybeWorld = Room & { world?: RoomWorld };

/**
 * Whether a room keeps the character in: its doors shut while a foe still fights. The guardian of a cleared
 * floor holds nobody, since its fight is one to choose.
 */
export function isShut({ foes, world }: MaybeWorld): boolean {
	return world?.shut === true && foes.some((foe) => !isBeaten(foe) && !isGuardian(foe.species));
}

/** The ground nobody walks on, which arrows, spells and eyes go over: deep water and lava. */
const DEEP = "wl";

/** Whether the ground of a tile keeps everyone on foot out of it. */
export function isDeep(ground: string | undefined): boolean {
	return ground !== undefined && ground !== "" && DEEP.includes(ground);
}

/** The row and the column of the tile under a point, or the closest one when it is past the edge. */
function tileUnder(room: Room, x: number, y: number): { column: number; row: number } {
	let { columns, rows } = sizeOf(room);
	return {
		column: Math.min(columns - 1, Math.max(0, Math.floor(x / TILE))),
		row: Math.min(rows - 1, Math.max(0, Math.floor(y / TILE))),
	};
}

/**
 * Whether a point is inside something that also stops arrows, spells and eyes: a wall, a pillar or
 * furniture. Past the edge, a doorway stays open unless it is shut.
 */
export function isWall(room: MaybeWorld, x: number, y: number): boolean {
	let { columns, rows } = sizeOf(room);
	let isOutside = x < 0 || y < 0 || x >= columns * TILE || y >= rows * TILE;
	if (isOutside && isShut(room)) return true;
	let { column, row } = tileUnder(room, x, y);
	return room.tiles[row]![column] !== ".";
}

/** The dummy whose own solid tile holds a point, which an arrow or a spell hits instead of a wall. */
export function dummyAt({ foes }: Pick<Room, "foes">, x: number, y: number): Foe | undefined {
	return foes.find(
		(foe) =>
			foe.isDummy === true && Math.abs(x - foe.x) <= TILE / 2 && y <= foe.y && y > foe.y - TILE,
	);
}

/** Whether nobody can stand on a point: a wall, a pillar, deep water or lava. */
export function isSolid(room: MaybeWorld, x: number, y: number): boolean {
	let { column, row } = tileUnder(room, x, y);
	return isDeep(room.world?.ground[row]?.[column]) || isWall(room, x, y);
}

/** Whether a point is in a doorway, where foes never step. */
export function isDoorway(x: number, y: number): boolean {
	return x < TILE || y < 3 * TILE || x > SCREEN.width - TILE || y > SCREEN.height - TILE;
}

/** Whether a line between two points meets nothing that stops it. */
function isFree(
	room: MaybeWorld,
	from: Vector,
	to: Vector,
	stops: (room: MaybeWorld, x: number, y: number) => boolean,
): boolean {
	let steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 6);
	for (let i = 1; i < steps; i++) {
		let share = i / steps;
		let x = from.x + (to.x - from.x) * share;
		if (stops(room, x, from.y + (to.y - from.y) * share)) return false;
	}
	return true;
}

/** Whether nothing solid stands between two points, so a figure can walk straight. */
export function isClear(room: MaybeWorld, from: Vector, to: Vector): boolean {
	return isFree(room, from, to, isSolid);
}

/** Whether a shot or a look goes straight from one point to another, over deep water and lava. */
export function isInSight(room: MaybeWorld, from: Vector, to: Vector): boolean {
	return isFree(room, from, to, isWall);
}

/** Where the stairs and the passage stand, on opposite sides of the rooms that hold them. */
export const LANDINGS = { left: { x: 56, y: 76 }, right: { x: 264, y: 76 } } as const;

/** Where the character stands after coming out of stairs or a passage; no foe waits there. */
export const BESIDE = { left: { x: 80, y: 90 }, right: { x: 240, y: 90 } } as const;
