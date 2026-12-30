/**
 * The measures of a room: its tiles, its doors, what is solid in it and where its stairs stand. Every
 * other part of the game that walks, draws or fills a room reads them from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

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

/** A hall's size in screens and in tiles: two across and two down, over which the view follows the character. */
export const HALL = {
	across: 2,
	down: 2,
	columns: ROOM.columns * 2,
	rows: ROOM.rows * 2,
} as const;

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

/**
 * The tiles of a room of any size with a door that leads out of one of its screens, and floor from it to
 * whatever floor the room already has in front of it, so a room narrower than its screen has a way in.
 */
export function carveDoor(
	tiles: ReadonlyArray<string>,
	side: Side,
	screen: Vector = { x: 0, y: 0 },
): string[] {
	let rows = tiles.map((row) => row.split(""));
	let step = STEPS[OPPOSITE[side]];
	let across = { x: Math.abs(step.y), y: Math.abs(step.x) };
	let [first] = DOORWAYS[side];
	let at = { x: first![0] + screen.x * ROOM.columns, y: first![1] + screen.y * ROOM.rows };
	let isOnWall = side === "up" ? 3 : 1;
	for (let far = 0; ; far++) {
		let pair = [0, 1].map((one) => ({
			x: at.x + step.x * far + across.x * one,
			y: at.y + step.y * far + across.y * one,
		}));
		if (pair.some(({ x, y }) => rows[y]?.[x] === undefined)) break;
		if (far >= isOnWall && pair.every(({ x, y }) => rows[y]![x] !== "#")) break;
		for (let { x, y } of pair) if (rows[y]![x] === "#") rows[y]![x] = ".";
	}
	return rows.map((row) => row.join(""));
}

/** The tiles of a room of one screen with the opening of a door in one of its walls. */
export function openWall(tiles: ReadonlyArray<string>, side: Side): string[] {
	let rows = tiles.map((row) => row.split(""));
	for (let [column, row] of DOORWAYS[side]) rows[row]![column] = ".";
	return rows.map((row) => row.join(""));
}

/** The tiles of a room: walls all around, the interior, and an opening for each door. */
export function buildTiles(interior: ReadonlyArray<string>, doors: Room["doors"]): string[] {
	let wall = "#".repeat(ROOM.columns);
	let rows = [wall, wall, wall, ...interior.map((row) => `#${row}#`), wall];
	return SIDES.filter((side) => doors[side] !== undefined).reduce(openWall, rows);
}

/** A room's size in tiles: a screen, or more in the town. */
export function sizeOf(room: Room): { columns: number; rows: number } {
	return { columns: room.tiles[0]!.length, rows: room.tiles.length };
}

/** The kinds of room with the view to themselves, which stand on no grid whatever they measure. */
const APART: ReadonlySet<RoomWorld["kind"] | undefined> = new Set<RoomWorld["kind"] | undefined>([
	"city",
	"lair",
	undefined,
]);

/**
 * Whether a room is the den of a dragon with a name: the room of a boss, a screen and a half each way. The grid of its
 * floor gives it one place, and it reaches past it on every side but the one of its only door.
 */
export function isDen({ tiles, world }: Tiled & Pick<MaybeWorld, "world">): boolean {
	return world?.kind === "boss" && tiles[0]!.length > ROOM.columns;
}

/** How many screens a room takes on the grid of its floor: one, two in a row, or four as a hall does. */
export function spanOf({ tiles, world }: MaybeWorld): { across: number; down: number } {
	if (APART.has(world?.kind) || isDen({ tiles, world })) return { across: 1, down: 1 };
	return { across: tiles[0]!.length / ROOM.columns, down: tiles.length / ROOM.rows };
}

/** Whether a room is a hall. */
export function isHall({ world }: MaybeWorld): boolean {
	return world?.kind === "hall";
}

/** Whether a room is the sanctuary of an element. */
export function isSanctuary({ world }: MaybeWorld): boolean {
	return world?.kind === "sanctuary";
}

/** Whether a room is the lair of Tiamat, which only the stairs behind its door lead to. */
export function isLair({ world }: MaybeWorld): boolean {
	return world?.kind === "lair";
}

/** Whatever is measured by its tiles, as a room is. */
interface Tiled {
	tiles: ReadonlyArray<string>;
}

/**
 * How far along its wall a door is from where a room of one screen has it, in pixels. A larger room has each
 * one over the screen it leads out of, in line with the room behind it.
 */
export function doorShift({ tiles }: Tiled, side: Side = "up"): number {
	let isLying = side === "up" || side === "down";
	let edge = iife(() => {
		if (side === "up") return tiles[0]!;
		if (side === "down") return tiles.at(-1)!;
		return tiles.map((row) => (side === "left" ? row[0] : row.at(-1))).join("");
	});
	let first = edge.indexOf(".");
	let [column, row] = DOORWAYS[side][0]!;
	return first < 0 ? 0 : (first - (isLying ? column : row)) * TILE;
}

/** How far a door is from where a room of one screen has it, along its wall and out to the edge of a larger room. */
export function doorOffset({ tiles }: Tiled, side: Side): Vector {
	let shift = doorShift({ tiles }, side);
	let more = {
		x: (tiles[0]!.length - ROOM.columns) * TILE,
		y: (tiles.length - ROOM.rows) * TILE,
	};
	if (side === "up" || side === "down") return { x: shift, y: side === "down" ? more.y : 0 };
	return { x: side === "right" ? more.x : 0, y: shift };
}

/** The middle of the opening of a door, on the edge of the floor it leads to. */
export function doorAt(room: Tiled, side: Side): Vector {
	let shift = doorShift(room, side);
	let [width, height] = [room.tiles[0]!.length * TILE, room.tiles.length * TILE];
	return {
		up: { x: SCREEN.width / 2 + shift, y: 2.5 * TILE },
		down: { x: SCREEN.width / 2 + shift, y: height - TILE / 2 },
		left: { x: TILE / 2, y: 7 * TILE + shift },
		right: { x: width - TILE / 2, y: 7 * TILE + shift },
	}[side];
}

/** How far along the box of a room on a map its door is, in pixels of the floor: in the middle of it for a den. */
export function wayShift(room: MaybeWorld, side: Side): number {
	return isDen(room) ? 0 : doorShift(room, side);
}

/**
 * Where the upper left corner of a room is on its whole floor, in pixels. A den is moved so its door meets the one of
 * the room before it, and every other is in its place of the grid.
 */
export function cornerOf(rooms: ReadonlyArray<MaybeWorld>, room: MaybeWorld): Vector {
	let grid = { x: room.at.x * SCREEN.width, y: room.at.y * SCREEN.height };
	let [side] = Object.keys(room.doors) as Side[];
	let before = side === undefined ? undefined : rooms[room.doors[side]!];
	if (!isDen(room) || side === undefined || before === undefined) return grid;
	let from = cornerOf(rooms, before);
	let [mine, theirs] = [doorAt(room, side), doorAt(before, OPPOSITE[side])];
	let [own, other] = [sizeOf(room), sizeOf(before)];
	return {
		up: { x: from.x + theirs.x - mine.x, y: from.y + other.rows * TILE },
		down: { x: from.x + theirs.x - mine.x, y: from.y - own.rows * TILE },
		left: { x: from.x + other.columns * TILE, y: from.y + theirs.y - mine.y },
		right: { x: from.x - own.columns * TILE, y: from.y + theirs.y - mine.y },
	}[side];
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

/**
 * Whether the ground of a tile keeps everyone on foot out of it, while arrows, spells and eyes go over: deep
 * water and lava.
 */
export function isDeep(ground: string | undefined): boolean {
	return ground === "w" || ground === "l";
}

/** The sign of the tile a chest takes: drawn as floor under it, and too low to stop a shot, a spell or a look. */
export const CHEST_TILE = "c";

/** The tile of a line of them that holds a place along it, or the closest one when it is past the edge. */
function under(place: number, count: number): number {
	return Math.min(count - 1, Math.max(0, Math.floor(place / TILE)));
}

/**
 * Whether a point is inside something that also stops arrows, spells and eyes: a wall, a pillar or
 * furniture. A doorway stays open, past the edge too, unless its door is shut.
 */
export function isWall(room: MaybeWorld, x: number, y: number): boolean {
	let { tiles } = room;
	let columns = tiles[0]!.length;
	let isOutside = x < 0 || y < 0 || x >= columns * TILE || y >= tiles.length * TILE;
	if ((isOutside || isDoorway(room, x, y)) && isShut(room)) return true;
	let sign = tiles[under(y, tiles.length)]![under(x, columns)];
	return sign !== "." && sign !== CHEST_TILE;
}

/** The dummy whose own solid tile holds a point, which an arrow or a spell hits instead of a wall. */
export function dummyAt({ foes }: Pick<Room, "foes">, x: number, y: number): Foe | undefined {
	return foes.find(
		(foe) =>
			foe.isDummy === true && Math.abs(x - foe.x) <= TILE / 2 && y <= foe.y && y > foe.y - TILE,
	);
}

/** The sign of the tile under a point, and that of its ground. */
function signsAt({ tiles, world }: MaybeWorld, x: number, y: number): (string | undefined)[] {
	let [row, column] = [under(y, tiles.length), under(x, tiles[0]!.length)];
	return [tiles[row]![column], world?.ground[row]?.[column]];
}

/** Whether a point stops a spell: a wall, a pillar, deep water or lava. A chest is low enough to go over. */
export function stopsSpell(room: MaybeWorld, x: number, y: number): boolean {
	return isWall(room, x, y) || isDeep(signsAt(room, x, y)[1]);
}

/** Whether nobody can stand on a point: a wall, a pillar, a chest, deep water or lava. */
export function isSolid(room: MaybeWorld, x: number, y: number): boolean {
	return stopsSpell(room, x, y) || signsAt(room, x, y)[0] === CHEST_TILE;
}

/** Whether a point is in a doorway, where foes never step. */
export function isDoorway({ tiles }: Pick<Room, "tiles">, x: number, y: number): boolean {
	let [width, height] = [tiles[0]!.length * TILE, tiles.length * TILE];
	return x < TILE || y < 3 * TILE || x > width - TILE || y > height - TILE;
}

/** The point nearest to another where feet stand clear of every doorway of a room. */
export function keepInside({ tiles }: Pick<Room, "tiles">, { x, y }: Vector): Vector {
	let right = (tiles[0]!.length - 1) * TILE - 5;
	let bottom = (tiles.length - 1) * TILE;
	return {
		x: Math.min(right, Math.max(TILE + 5, x)),
		y: Math.min(bottom, Math.max(3 * TILE + 6, y)),
	};
}

/** Brings whoever stands where a door has shut to the floor in front of it, and leaves everyone else in place. */
export function clearDoors(room: MaybeWorld, figure: Vector): void {
	if (!isShut(room)) return;
	Object.assign(figure, keepInside(room, figure));
}

/** The corners of a figure's feet, from the point it stands on. */
const FOOTPRINT: ReadonlyArray<Vector> = [-5, 5].flatMap((x) => [0, -6].map((y) => ({ x, y })));

/**
 * The closest place to stand for whatever was left where today there is a chest, the furniture of a safe zone, the scenery
 * of a room made by hand or a pillar of a den, as in a trip saved before it was there. Anywhere else a point stays as it is.
 */
export function stepOffFurniture(room: MaybeWorld, { x, y }: Vector): Vector {
	let { tiles, world } = room;
	let isOnFurniture = FOOTPRINT.some((corner) => {
		let sign = tiles[Math.floor((y + corner.y) / TILE)]?.[Math.floor((x + corner.x) / TILE)];
		let isFurnished = world?.kind === "safe" || world?.adorned === true;
		let isPiece = (isFurnished && sign === "x") || (sign === "o" && isDen(room));
		return sign === CHEST_TILE || isPiece;
	});
	return isOnFurniture ? closestFloor(room, { x, y }) : { x, y };
}

/** The same for whatever is always somewhere to be reached, as a bag or a grave: out of the rock of a wall too. */
export function stepOutOfRock(room: MaybeWorld, { x, y }: Vector): Vector {
	let isInRock = room.tiles[Math.floor((y - 3) / TILE)]?.[Math.floor(x / TILE)] === "#";
	return isInRock ? closestFloor(room, { x, y }) : stepOffFurniture(room, { x, y });
}

/** The closest place to a point of a room where feet have floor under them. */
export function closestFloor(room: MaybeWorld, { x, y }: Vector): Vector {
	let { tiles, world } = room;
	let free = tiles.flatMap((line, row) =>
		Array.from(line).flatMap((sign, column) => {
			let at = { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE + 3 };
			let isFree = sign === "." && !isDeep(world?.ground[row]?.[column]);
			return isFree && !isDoorway(room, at.x, at.y) ? [at] : [];
		}),
	);
	let away = (at: Vector) => Math.hypot(at.x - x, at.y - y);
	return free.reduce((best, at) => (away(at) < away(best) ? at : best));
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

/** Whether nothing between two points stops a spell. */
export function isSpellClear(room: MaybeWorld, from: Vector, to: Vector): boolean {
	return isFree(room, from, to, stopsSpell);
}

/** Whether a shot or a look goes straight from one point to another, over deep water and lava. */
export function isInSight(room: MaybeWorld, from: Vector, to: Vector): boolean {
	return isFree(room, from, to, isWall);
}

/** Where the stairs and the passage stand, on opposite sides of the rooms that hold them. */
export const LANDINGS = { left: { x: 56, y: 76 }, right: { x: 264, y: 76 } } as const;

/** How far down a room the feet of whoever is in front of a hole in the far wall are, as close as they get. */
export const WALL_FOOT = 54;

/** Where the character stands after coming out of stairs or a passage; no foe waits there. */
export const BESIDE = { left: { x: 80, y: 90 }, right: { x: 240, y: 90 } } as const;

/**
 * Where the near end of a passage opens in the first room of any floor, and where whoever takes it back comes
 * out: always the same place, on a row that leads straight to the stairs up, so the way out is learned once.
 */
export const PASSAGE_IN = {
	spot: { x: LANDINGS.right.x, y: WALL_FOOT },
	landing: { x: BESIDE.right.x, y: LANDINGS.right.y + 10 },
} as const;

/** Where they stand in the room at the end of a floor, on a row no pillar of a boss room cuts, so the way out is straight. */
export const BESIDE_END = { left: { x: 80, y: 78 }, right: { x: 240, y: 78 } } as const;

/** Where they stand in the room at the end of a floor whatever it measures: its stairs keep their distance to the corner. */
export function besideEnd(room: Tiled): { left: Vector; right: Vector } {
	let { left, right } = BESIDE_END;
	let more = (room.tiles[0]!.length - ROOM.columns) * TILE;
	return { left: { ...left }, right: { x: right.x + more, y: right.y } };
}
