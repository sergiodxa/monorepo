/**
 * The dens of the dragons with a name: the room at the end of their floor, opened to a screen and a half each way so
 * they fit in it. It is made from the finished room of one screen, so the rest of the floor stays what its seed gave.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Side, Vector } from "../types";

import type { MaybeWorld } from "./geometry";
import type { Grave } from "./types";

import { DEN } from "./balance";
import { endOf } from "./dungeon";
import { carveDoor, closestFloor, isDen, ROOM, sizeOf, TILE } from "./geometry";

/** What a den has more than a room of one screen, in pixels. */
const MORE = {
	x: (DEN.columns - ROOM.columns) * TILE,
	y: (DEN.rows - ROOM.rows) * TILE,
} as const;

/**
 * Its pillars: far enough from the middle for a dragon to stand between them with its wings open, and out of the rows
 * of the stairs and of the side doors.
 */
const PILLARS: ReadonlyArray<readonly [column: number, row: number]> = [
	[8, 7],
	[21, 7],
	[8, 12],
	[21, 12],
];

/** The part of the den each door leads out of, in screens, which leaves it in the middle of its side. */
const DOORWAYS: Readonly<Record<Side, Vector>> = {
	up: { x: 0.25, y: 0 },
	down: { x: 0.25, y: 0.5 },
	left: { x: 0, y: 0.25 },
	right: { x: 0.5, y: 0.25 },
};

/** Where each vein of a far wall of one screen goes in the wider one, by its column: clear of the door and the passage. */
const VEINS: Readonly<Record<number, number>> = { 2: 2, 5: 7, 7: 10, 12: 19, 14: 22, 17: 27 };

/** The tiles of a den with its only door open. */
export function tilesOfDen(doors: MaybeWorld["doors"]): string[] {
	let tiles = Array.from({ length: DEN.rows }, (_, row) =>
		Array.from({ length: DEN.columns }, (_column, column) => {
			let isEdge = column === 0 || column === DEN.columns - 1 || row < 3 || row === DEN.rows - 1;
			if (isEdge) return "#";
			return PILLARS.some(([x, y]) => x === column && y === row) ? "o" : ".";
		}).join(""),
	);
	return (Object.keys(doors) as Side[]).reduce(
		(open, side) => carveDoor(open, side, DOORWAYS[side]),
		tiles,
	);
}

/** The place inside the walls of a room of one screen that a place of the den grew from. */
function grownFrom(
	place: number,
	far: number,
	{ den, room }: { den: number; room: number },
): number {
	return Math.min(far + room - 1, far + Math.floor(((place - far) * room) / den));
}

/** The ground of a room of one screen grown to the size of the den, so a pool keeps its corner and its share of floor. */
function growGround(ground: ReadonlyArray<string>, tiles: ReadonlyArray<string>): string[] {
	let across = { den: DEN.columns - 2, room: ROOM.columns - 2 };
	let down = { den: DEN.rows - 4, room: ROOM.rows - 4 };
	return tiles.map((line, row) =>
		Array.from(line, (sign, column) => {
			let isInside = column > 0 && column < DEN.columns - 1 && row > 2 && row < DEN.rows - 1;
			if (sign !== "." || !isInside) return ".";
			return ground[grownFrom(row, 3, down)]![grownFrom(column, 1, across)]!;
		}).join(""),
	);
}

/** A place of a room of one screen in the den, as far from the middle as it was, and off its pillars. */
function moved(den: MaybeWorld, { x, y }: Vector): Vector {
	let at = { x: x + MORE.x / 2, y: y + MORE.y / 2 };
	let isClear = [-6, 6].every(
		(side) => den.tiles[Math.floor((at.y - 3) / TILE)]![Math.floor((at.x + side) / TILE)] === ".",
	);
	return isClear ? at : closestFloor(den, at);
}

/**
 * Opens the room of the boss of a finished floor into a den. Whoever waits in it keeps its distance to the middle, the
 * ways of the far wall keep theirs to the corners, and a grave dug in it is where its owner fell.
 */
export function openDen(
	rooms: MaybeWorld[],
	{ floor, grave }: { floor: number; grave: Grave | null },
): void {
	let den = rooms[endOf(rooms)];
	let world = den?.world;
	if (den === undefined || world?.kind !== "boss" || isDen(den)) return;
	den.tiles = tilesOfDen(den.doors);
	world.ground = growGround(world.ground, den.tiles);
	world.veins = world.veins.map(({ x, y }) => {
		let column = Math.floor(x / TILE);
		return { x: x + ((VEINS[column] ?? column) - column) * TILE, y };
	});
	for (let foe of den.foes) Object.assign(foe, moved(den, foe));
	if (world.boss !== null) Object.assign(world.boss, moved(den, world.boss));
	for (let way of den.fixtures) if (way.kind === "stairs-down") way.x += MORE.x;
	for (let fixture of world.fixtures) {
		let own = fixture.kind === "grave" && grave?.floor === floor ? grave : null;
		Object.assign(fixture, own === null ? moved(den, fixture) : graveIn(den, own));
	}
}

/** Where the grave of an earlier character is in the den: where they fell, or the closest floor to it. */
function graveIn(den: MaybeWorld, grave: Vector): Vector {
	let { columns, rows } = sizeOf(den);
	let at = {
		x: Math.min((columns - 1.5) * TILE, Math.max(TILE * 1.5, grave.x)),
		y: Math.min((rows - 1.5) * TILE, Math.max(TILE * 3.75, grave.y)),
	};
	return den.tiles[Math.floor((at.y - 3) / TILE)]![Math.floor(at.x / TILE)] === "."
		? at
		: closestFloor(den, at);
}
