/**
 * The small wrong details of some rooms: one little thing that is not as it should be, which nobody mentions. They
 * are only drawings, so what the seed put in a room and what a save keeps stay the same. Only the table of the safe zones
 * takes floor of its own, as the rest of their furniture does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Vector } from "../types";

import { freeTilesOf } from "../styles/lay";

import type { MaybeWorld } from "./geometry";
import type { Charted } from "./strata";
import type { RoomKind, RoomWorld, StratumId, WorldRoom } from "./types";

import { ODDITIES } from "./balance";
import { TILE } from "./geometry";
import { hasSafeZone, stratumOf, stratumOfStyle } from "./strata";

/** What a detail is drawn on: the far wall, the floor, the place of some pillars side by side, or open floor of a safe zone. */
export type OddityForm = "wall" | "floor" | "pillar" | "furniture";

/** What a detail needs of a room. */
interface OddityShape {
	form: OddityForm;
	/** The tiles it takes, which for what stands are the ones side by side by the ones of its height. */
	columns: number;
	rows: number;
	/** The strata it is odd in. */
	fits: ReadonlyArray<StratumId>;
}

/** Every detail, with the room it takes. */
export const ODDITY_SHAPES = {
	/** A door drawn in chalk by somebody who wanted one there. */
	"chalk-door": { form: "wall", columns: 2, rows: 2, fits: ["caves", "ruins"] },
	/** A window with curtains and a sunny morning behind them. */
	window: { form: "wall", columns: 2, rows: 2, fits: ["frozen", "forge"] },
	/** A line of washing, with one sock for somebody very large. */
	washing: { form: "wall", columns: 3, rows: 2, fits: ["frozen"] },
	/** How somebody grew, year by year, and then all at once. */
	heights: { form: "wall", columns: 2, rows: 2, fits: ["caves", "forest"] },
	/** Footprints that stop in the middle of the floor. */
	footprints: { form: "floor", columns: 5, rows: 1, fits: ["caves", "frozen"] },
	/** The shadow of a pillar that is not there. */
	shadow: { form: "floor", columns: 3, rows: 2, fits: ["caves", "ruins", "forge"] },
	/** A flower between two hot slabs, and the can somebody waters it with. */
	flower: { form: "floor", columns: 1, rows: 1, fits: ["forge"] },
	/** A puddle that reflects the moon, under a ceiling of stone. */
	puddle: { form: "floor", columns: 2, rows: 1, fits: ["forest", "ruins"] },
	/** Fallen leaves in order of color and of size. */
	leaves: { form: "floor", columns: 2, rows: 1, fits: ["forest"] },
	/** A row of mushrooms, one of which is a cup of tea. */
	mushrooms: { form: "floor", columns: 2, rows: 1, fits: ["caves", "forest"] },
	/** A table set for two in a safe zone, with the soup still warm and nobody at it. */
	table: {
		form: "furniture",
		columns: 2,
		rows: 2,
		fits: ["caves", "forest", "ruins", "forge", "frozen"],
	},
	/** A snowman beside the lava, dressed for the beach. */
	snowman: { form: "pillar", columns: 1, rows: 2, fits: ["forge"] },
} as const satisfies Record<string, OddityShape>;

/** A detail by its name. */
export type OddityId = keyof typeof ODDITY_SHAPES;

/** Every detail, in the order the seed reads them. */
export const ODDITY_IDS = Object.keys(ODDITY_SHAPES) as OddityId[];

/** A detail in a room, by the upper left corner of its drawing, in pixels. */
export interface Oddity extends Vector {
	id: OddityId;
}

/** The kinds of room that can have one: the ones of common floor, without stairs or a boss to look at. */
const KINDS: ReadonlySet<RoomKind> = new Set<RoomKind>([
	"combat",
	"hazard",
	"nest",
	"quiet",
	"champion",
]);

/** The other decorations a room can have, by the field of its world they are in; one is enough for a room. */
const OTHERS = ["adorned", "idols", "enormous"] as const;

/** The shape of a detail, with what all of them have in common. */
export function shapeOf(id: OddityId): OddityShape {
	return ODDITY_SHAPES[id];
}

/**
 * Whether a room is of a kind a detail goes in, which one that a king took afterwards is not. Nobody would sit to eat
 * among monsters, so what is furniture is only in the safe zones.
 */
export function canBeOdd({ kind }: Pick<RoomWorld, "kind">, id: OddityId): boolean {
	return shapeOf(id).form === "furniture" ? kind === "safe" : KINDS.has(kind);
}

/** The details that take turns on the floors with monsters. */
const COMMON = ODDITY_IDS.filter((id) => shapeOf(id).form !== "furniture");

/** Whether the safe zone of a floor is the one with the table, among the several of its stretch of floors. */
export function hasTable(seed: number, floor: number): boolean {
	if (!hasSafeZone(floor)) return false;
	let stretch = Math.floor(floor / ODDITIES.table);
	let floors = Array.from(
		{ length: ODDITIES.table },
		(_, index) => stretch * ODDITIES.table + index,
	);
	return (
		createRandom(seed).derive(`oddity-table-${stretch}`).pick(floors.filter(hasSafeZone)) === floor
	);
}

/** The floor that has one among the few of its turn. */
function floorOfTurn(seed: number, turn: number): number {
	let { every, from } = ODDITIES;
	return (
		from +
		turn * every +
		createRandom(seed)
			.derive(`oddity-floor-${turn}`)
			.int(0, every - 1)
	);
}

/**
 * The details a floor may have, from the one it should to the ones that take its place where that one does not fit; empty
 * on most floors. The ones seen least on the floors above come first, so a playthrough seldom repeats one.
 */
export function odditiesOn(seed: number, floor: number, world?: Charted): OddityId[] {
	let last = Math.floor((floor - ODDITIES.from) / ODDITIES.every);
	if (last < 0 || floorOfTurn(seed, last) !== floor) return [];
	let times = new Map<OddityId, number>(COMMON.map((id) => [id, 0]));
	let order: OddityId[] = [];
	for (let turn = 0; turn <= last; turn++) {
		let stratum = stratumOfStyle(stratumOf(seed, floorOfTurn(seed, turn), world).style);
		let fitting = COMMON.filter((id) => shapeOf(id).fits.includes(stratum));
		order = createRandom(seed).derive(`oddity-${turn}`).shuffle(fitting);
		order.sort((one, other) => times.get(one)! - times.get(other)!);
		times.set(order[0]!, times.get(order[0]!)! + 1);
	}
	return order;
}

/** A number of a thing without a known shape, or null when it has none by that name. */
function numberOf(thing: object, name: string): number | null {
	let value: unknown = Reflect.get(thing, name);
	return typeof value === "number" ? value : null;
}

/** The points of a straight line, one for each tile it crosses. */
function along(from: Vector, to: Vector): Vector[] {
	let steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / TILE));
	return Array.from({ length: steps + 1 }, (_, step) => ({
		x: from.x + ((to.x - from.x) * step) / steps,
		y: from.y + ((to.y - from.y) * step) / steps,
	}));
}

/** The middle of a tile. */
function middleOf(column: number, row: number): Vector {
	return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
}

/**
 * Everything the style of a floor laid in a room, as points of it. Each style keeps its detail in a shape of its own, all
 * made of the same few parts: points, tiles, lines between either and rows of marked tiles.
 */
export function pointsOf(laid: unknown): Vector[] {
	if (Array.isArray(laid)) {
		return laid.flatMap((part, row) =>
			typeof part === "string"
				? Array.from(part).flatMap((sign, column) => (sign === "x" ? [middleOf(column, row)] : []))
				: pointsOf(part),
		);
	}
	if (typeof laid !== "object" || laid === null) return [];
	let points = Object.values(laid).flatMap(pointsOf);
	let read = (name: string) => numberOf(laid, name);
	let [x, y, column, row] = ["x", "y", "column", "row"].map(read);
	if (x != null && y != null) points.push({ x, y });
	if (column != null && row != null) points.push(middleOf(column, row));
	let [line, from, to] = ["line", "from", "to"].map(read);
	if (line != null && from != null && to != null) {
		let isAcross = Reflect.get(laid, "along") === "x";
		let at = (place: number) => (isAcross ? middleOf(place, line) : middleOf(line, place));
		points.push(...along(at(from), at(to)));
	}
	let ends = [Reflect.get(laid, "from"), Reflect.get(laid, "to")].map(pointsOf);
	if (ends[0]!.length === 1 && ends[1]!.length === 1)
		points.push(...along(ends[0]![0]!, ends[1]![0]!));
	return points;
}

/** How far a point is from the box of a drawing; 0 inside it. */
function gapTo({ x, y }: Vector, from: Vector, { columns, rows }: OddityShape): number {
	let right = from.x + columns * TILE;
	let bottom = from.y + rows * TILE;
	return Math.hypot(Math.max(from.x - x, 0, x - right), Math.max(from.y - y, 0, y - bottom));
}

/** The tiles side by side that the crystal of a room needs in its far wall, with the frame of a door at each end. */
const CRYSTAL_WIDTH = 5;

/** Whether a room has far wall left for its crystal, which lights every dark room, beside some columns of a row of it. */
function leavesWall(
	tiles: ReadonlyArray<string>,
	{ from, to }: { from: number; to: number },
	foot: number,
): boolean {
	return tiles.some((line, row) => {
		let below = tiles[row + 1] ?? "";
		let face = Array.from(line, (sign, column) => {
			let isTaken = row === foot && column >= from && column < to;
			let isWall = sign === "#" && tiles[row - 1]?.[column] === "#" && below[column] === ".";
			return isWall && !isTaken ? "#" : ".";
		});
		return face.join("").includes("#".repeat(CRYSTAL_WIDTH));
	});
}

/** Whether what a detail is drawn on is there, from the column and the row of its upper left corner. */
function hasPlace(
	{ tiles, world }: WorldRoom,
	free: ReadonlyArray<string>,
	{ columns, form, rows }: OddityShape,
	[left, top]: readonly [column: number, row: number],
): boolean {
	let foot = top + rows - 1;
	let sign = (column: number, row: number) => tiles[row]?.[column];
	let every = (row: number, wanted: string, more = 0) =>
		Array.from({ length: columns + more * 2 }, (_, index) => sign(left - more + index, row)).every(
			(one) => one === wanted,
		);
	if (form === "wall") {
		let isFace = every(top - 1, "#", 1) && every(top, "#", 1) && every(foot, "#", 1);
		let isReached = every(foot + 1, ".", 1) && every(foot + 2, ".");
		return isFace && isReached && leavesWall(tiles, { from: left, to: left + columns }, foot);
	}
	if (form === "furniture") {
		let isOpen = [foot - 1, foot, foot + 1].every((row) => every(row, ".", 1));
		return isOpen && free[foot]?.slice(left, left + columns) === ".".repeat(columns);
	}
	if (form === "pillar") {
		let isApart = sign(left - 1, foot) === "." && sign(left + columns, foot) === ".";
		return isApart && every(foot, "o") && every(foot - 1, ".") && every(foot + 1, ".");
	}
	let isBare = Array.from({ length: rows }, (_, down) => top + down).every((row) => {
		let ground = world.ground[row]?.slice(left, left + columns) ?? "";
		return (
			free[row]?.slice(left, left + columns) === ".".repeat(columns) && /^[.in]+$/.test(ground)
		);
	});
	return isBare && !(tiles[foot + 1] ?? "").slice(left, left + columns).includes("o");
}

/**
 * Every place of a room where a detail can be, by its upper left corner in pixels. What is used in the room keeps its
 * distance from the whole drawing, and from the solid foot of what is furniture, which may rise in front of it.
 */
export function placesFor(room: WorldRoom, id: OddityId): Vector[] {
	let { fixtures, tiles, world } = room;
	let shape = shapeOf(id);
	let isFurniture = shape.form === "furniture";
	let base = isFurniture ? { ...shape, rows: 1 } : shape;
	let free = freeTilesOf(room);
	let used = [...fixtures, ...world.fixtures, ...world.veins];
	let laid = pointsOf(world.detail?.laid);
	return tiles.flatMap((line, row) =>
		Array.from(line).flatMap((_, column): Vector[] => {
			if (!hasPlace(room, free, shape, [column, row])) return [];
			let from = { x: column * TILE, y: row * TILE };
			let near = isFurniture ? { ...from, y: from.y + (shape.rows - 1) * TILE } : from;
			let isClear =
				used.every((one) => gapTo(one, near, base) >= ODDITIES.used) &&
				laid.every((one) => gapTo(one, from, shape) >= ODDITIES.laid);
			return isClear ? [from] : [];
		}),
	);
}

/** Whether nothing else decorates a room of a finished floor. */
function isPlain(room: MaybeWorld): room is WorldRoom {
	let { world } = room;
	return world !== undefined && OTHERS.every((field) => !(field in world));
}

/** The first of some rooms with a place for one of some details, and where it goes. */
function findPlace(
	rooms: ReadonlyArray<WorldRoom>,
	ids: ReadonlyArray<OddityId>,
	random: SeededRandom,
): { room: WorldRoom; oddity: Oddity } | null {
	for (let id of ids) {
		for (let room of random.shuffle(rooms.filter(({ world }) => canBeOdd(world, id)))) {
			let places = placesFor(room, id);
			if (places.length > 0) return { room, oddity: { id, ...random.pick(places) } };
		}
	}
	return null;
}

/** Makes the floor under what stands in a safe zone solid, as it is under the rest of its furniture. */
function furnish(room: WorldRoom, { id, x, y }: Oddity): void {
	let { columns, rows } = shapeOf(id);
	let foot = y / TILE + rows - 1;
	let from = x / TILE;
	room.tiles = room.tiles.map((line, row) =>
		row === foot ? line.slice(0, from) + "x".repeat(columns) + line.slice(from + columns) : line,
	);
}

/**
 * Leaves its detail on a finished floor, when it is the turn of that floor to have one, from a stream of its own. It
 * goes after every other decoration, whose rooms it leaves alone.
 */
export function leaveOddities(
	seed: number,
	{ floor, world }: { floor: number; world?: Charted },
	rooms: ReadonlyArray<MaybeWorld>,
): void {
	let ids: OddityId[] = hasTable(seed, floor) ? ["table"] : odditiesOn(seed, floor, world);
	if (ids.length === 0) return;
	let random = createRandom(seed).derive(`oddities-${floor}`);
	let found = findPlace(rooms.filter(isPlain), ids, random);
	if (found === null) return;
	let { oddity, room } = found;
	room.world.oddity = oddity;
	if (shapeOf(oddity.id).form === "furniture") furnish(room, oddity);
}
