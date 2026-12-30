/**
 * Gives the rooms of a floor their sizes and outlines once it is known what each one is for: some take the free
 * space beside them, and most stop being a rectangle. Which rooms there are and what each door leads to stay as
 * they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Room, Vector } from "../types";

import type { RoomKind, StyleId } from "./types";

import { LARGE, SHAPES } from "./balance";
import { buildTiles, carveDoor, ROOM, SIDES } from "./geometry";
import { INTERIORS, MORE_INTERIORS } from "./interiors";
import { cut, isSound, pickShape } from "./shapes";

/** A rectangle of screens on the grid of a floor. */
interface Plot extends Vector {
	across: number;
	down: number;
}

/** What the rooms of a floor are given their outlines from. */
interface Drawing {
	seed: number;
	floor: number;
	style: StyleId;
	kinds: ReadonlyArray<RoomKind>;
}

/** The kinds of room that can take several screens: the ones with a fight in them that nothing else needs whole. */
const GROWING: ReadonlySet<RoomKind> = new Set<RoomKind>(["combat", "hazard", "nest", "champion"]);

/** The kinds of room that keep the rectangle everything in them was placed for. */
const SQUARE: ReadonlySet<RoomKind> = new Set<RoomKind>(["safe", "boss"]);

/** The kinds of room with stairs in them. */
const WITH_STAIRS: ReadonlySet<RoomKind> = new Set<RoomKind>(["entrance", "camp", "stairs"]);

/** The larger plots that have a room's own screen in them, the ones of four screens first when asked. */
function plotsAround({ x, y }: Vector, isFour: boolean): Plot[] {
	let lying = [0, 1].map((left) => ({ x: x - left, y, across: 2, down: 1 }));
	let standing = [0, 1].map((up) => ({ x, y: y - up, across: 1, down: 2 }));
	let four = lying.flatMap((plot) =>
		standing.map((other) => ({ x: plot.x, y: other.y, across: 2, down: 2 })),
	);
	return isFour ? four : [...lying, ...standing];
}

/** The screens a plot takes, each by its column and row on the grid. */
function screensOf({ across, down, x, y }: Plot): Vector[] {
	return Array.from({ length: across * down }, (_, index) => ({
		x: x + (index % across),
		y: y + Math.floor(index / across),
	}));
}

/** The plot of each room: its own screen, or that and the free ones beside it for a few of them. */
function plotsOf(
	rooms: ReadonlyArray<Room>,
	kinds: ReadonlyArray<RoomKind>,
	random: SeededRandom,
): Plot[] {
	let plots = rooms.map(({ at }): Plot => ({ ...at, across: 1, down: 1 }));
	let taken = new Set(plots.map(({ x, y }) => `${x} ${y}`));
	let most = {
		x: Math.max(...plots.map(({ x }) => x)),
		y: Math.max(...plots.map(({ y }) => y)),
	};
	let left = Array.from({ length: LARGE.most }, () => random.bool(LARGE.chance)).filter(Boolean);
	let able = rooms.filter(({ id }) => GROWING.has(kinds[id]!));
	for (let isFour of [true, false]) {
		for (let { at, id } of random.shuffle(able)) {
			if (left.length === 0) return plots;
			if (plots[id]!.across * plots[id]!.down > 1 || (isFour && !random.bool(LARGE.four))) continue;
			let free = plotsAround(at, isFour).filter((plot) =>
				screensOf(plot).every(({ x, y }) => {
					let isOwn = x === at.x && y === at.y;
					let isInside = x >= 0 && y >= 0 && x <= most.x && y <= most.y;
					return isInside && (isOwn || !taken.has(`${x} ${y}`));
				}),
			);
			if (free.length === 0) continue;
			plots[id] = random.pick(free);
			for (let { x, y } of screensOf(plots[id]!)) taken.add(`${x} ${y}`);
			left.pop();
		}
	}
	return plots;
}

/** The tiles of a room with walls around its inside and its doors open, all of them out of one of its screens. */
function wallAround(
	interior: ReadonlyArray<string>,
	doors: Room["doors"],
	screen: Vector,
): string[] {
	let wall = "#".repeat(interior[0]!.length + 2);
	let shut = [wall, wall, wall, ...interior.map((row) => `#${row}#`), wall];
	return SIDES.filter((side) => doors[side] !== undefined).reduce(
		(tiles, side) => carveDoor(tiles, side, screen),
		shut,
	);
}

/** An inside of a size with nothing cut out of it. */
function wholeOf({ height, width }: { width: number; height: number }): string[] {
	return Array.from({ length: height }, () => ".".repeat(width));
}

/**
 * Whether what stands in the room of some stairs keeps its place: its landings and passage in a row under the
 * whole far wall, and the fire of a camp in the middle.
 */
function keepsPlaces(tiles: ReadonlyArray<string>, kind: RoomKind): boolean {
	if (!WITH_STAIRS.has(kind)) return true;
	let isRowFree = [3, 4, 5].every((row) => tiles[row]!.slice(2, 18).replaceAll(".", "") === "");
	if (kind !== "camp") return isRowFree;
	return isRowFree && [6, 7, 8, 9].every((row) => tiles[row]!.slice(7, 13) === "......");
}

/** The tiles of an outline with the solid ground under the fire of a camp, which its room had before. */
function keepFire(tiles: ReadonlyArray<string>, { tiles: before }: Room): string[] {
	return tiles.map((line, row) =>
		Array.from(line, (sign, column) => (before[row]![column] === "x" ? "x" : sign)).join(""),
	);
}

/** Whether a tile and the eight around it are floor. */
function isInOpen(tiles: ReadonlyArray<string>, column: number, row: number): boolean {
	return [-1, 0, 1].every((down) =>
		[-1, 0, 1].every((across) => tiles[row + down]?.[column + across] === "."),
	);
}

/** Raises pillars where a room has open floor all around them, by a pattern of its own in each screen. */
function raisePillars(tiles: ReadonlyArray<string>, random: SeededRandom): string[] {
	let screens = {
		across: tiles[0]!.length / ROOM.columns,
		down: tiles.length / ROOM.rows,
	};
	let patterns = Array.from({ length: screens.across * screens.down }, () =>
		random.pick([...INTERIORS, ...MORE_INTERIORS]),
	);
	return tiles.map((line, row) =>
		Array.from(line, (sign, column) => {
			let screen = Math.floor(row / ROOM.rows) * screens.across + Math.floor(column / ROOM.columns);
			let pillar = patterns[screen]![(row % ROOM.rows) - 3]?.[(column % ROOM.columns) - 1];
			return pillar === "o" && isInOpen(tiles, column, row) ? "o" : sign;
		}).join(""),
	);
}

/** The tiles of a room with an outline of its own, or null for one that stays a rectangle of one screen. */
function outlineOf(
	{ at, doors }: Room,
	plot: Plot,
	{ kind, random, style }: { kind: RoomKind; random: SeededRandom; style: StyleId },
): string[] | null {
	let size = { width: plot.across * ROOM.columns - 2, height: plot.down * ROOM.rows - 4 };
	let own = { x: at.x - plot.x, y: at.y - plot.y };
	let isLarge = plot.across * plot.down > 1;
	for (let tries = 0; tries < SHAPES.tries; tries++) {
		let shape = pickShape(style, random);
		if (shape === "small" && (isLarge || kind === "nest")) continue;
		if (shape === null) break;
		let tiles = wallAround(cut(shape, size, random), doors, own);
		if (isSound(tiles) && keepsPlaces(tiles, kind)) return tiles;
	}
	return isLarge ? wallAround(wholeOf(size), doors, own) : null;
}

/** The rooms of a floor with their sizes and outlines, each with the number, the doors and the depth it had. */
export function drawOutlines(
	rooms: ReadonlyArray<Room>,
	{ floor, kinds, seed, style }: Drawing,
): Room[] {
	let random = createRandom(seed).derive(`outlines-${floor}`);
	let plots = plotsOf(rooms, kinds, random);
	return rooms.map((room, id) => {
		let kind = kinds[id]!;
		let plot = plots[id]!;
		if (SQUARE.has(kind)) return room;
		let own = random.derive(`room-${id}`);
		let tiles = outlineOf(room, plot, { kind, random: own, style });
		if (tiles === null) return room;
		let at = { x: plot.x, y: plot.y };
		return {
			...room,
			at,
			tiles: WITH_STAIRS.has(kind) ? keepFire(tiles, room) : raisePillars(tiles, own),
		};
	});
}

/** Whether a room is one screen with nothing cut out of it, which is how a room of old floors is. */
export function isPlain({ doors, tiles }: Pick<Room, "doors" | "tiles">): boolean {
	let plain = buildTiles(
		Array.from({ length: ROOM.rows - 4 }, () => ".".repeat(ROOM.columns - 2)),
		doors,
	);
	return (
		tiles.length === ROOM.rows &&
		tiles[0]!.length === ROOM.columns &&
		tiles.every((row, y) =>
			Array.from(row).every((sign, x) => (sign === "#") === (plain[y]![x] === "#")),
		)
	);
}
