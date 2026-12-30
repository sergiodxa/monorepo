/**
 * The enormous things of the dungeon: parts of something far too big for the room it shows in, on the far wall or under
 * the ice. They are only there to be seen, so they move nothing the seed placed and every playthrough has them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { MaybeWorld } from "./geometry";
import type { Charted } from "./strata";
import type { RoomKind, Stratum, StyleId } from "./types";

import { ENORMOUS } from "./balance";
import { TILE } from "./geometry";
import { hasBoss, hasSafeZone, isCity, stratumOf } from "./strata";

/** The two enormous things of each stratum, which take turns so a playthrough sees both. */
export const ENORMOUS_OF = {
	caves: ["ribs", "shell"],
	forest: ["root", "braid"],
	ruins: ["hand", "foot"],
	forge: ["gear", "chain"],
	frozen: ["sleeper", "tusk"],
	abyss: ["print", "eyelid"],
} as const satisfies Record<Stratum["id"], readonly [string, string]>;

/** One of the enormous things. */
export type EnormousId = (typeof ENORMOUS_OF)[Stratum["id"]][number];

/** An enormous thing in a room, by the tiles of the box it takes. */
export interface Enormous {
	id: EnormousId;
	column: number;
	row: number;
	columns: number;
	rows: number;
}

/**
 * How many tiles each one takes. One that goes on takes a whole stretch of wall, from one end to the other, and one
 * under the ice is seen only through it.
 */
export const ENORMOUS_SIZES: Readonly<
	Record<EnormousId, { columns: number; rows: number; goesOn?: true; isUnderIce?: true }>
> = {
	ribs: { columns: 8, rows: 3, goesOn: true },
	shell: { columns: 9, rows: 3 },
	root: { columns: 8, rows: 3, goesOn: true },
	braid: { columns: 8, rows: 3, goesOn: true },
	hand: { columns: 9, rows: 3 },
	foot: { columns: 9, rows: 3 },
	gear: { columns: 10, rows: 3 },
	chain: { columns: 8, rows: 3, goesOn: true },
	sleeper: { columns: 12, rows: 5, isUnderIce: true },
	tusk: { columns: 10, rows: 3 },
	print: { columns: 10, rows: 3 },
	eyelid: { columns: 10, rows: 3 },
};

/** The kinds of room that can have one: those with no scenery of their own. */
const KINDS: ReadonlySet<RoomKind> = new Set<RoomKind>([
	"combat",
	"hazard",
	"nest",
	"quiet",
	"champion",
]);

/** The styles whose detail is built into the far wall, which has to stay in sight. */
const WALLED: ReadonlySet<StyleId> = new Set<StyleId>(["labyrinth", "mine", "serpents", "temple"]);

/** Whether something of a room is used from in front of a stretch of its far wall, or hangs on it. */
function isTaken({ fixtures, world }: MaybeWorld, column: number, foot: number): boolean {
	let [x, y] = [(column + 0.5) * TILE, (foot + 1) * TILE];
	return [...fixtures, ...(world?.fixtures ?? [])].some(
		(one) => Math.abs(one.x - x) < ENORMOUS.clear && Math.abs(one.y - y) < ENORMOUS.clear,
	);
}

/** The stretches of far wall of a room with nothing on them, between two corners or the frames of its doors. */
export function stretchesOf(room: MaybeWorld): Omit<Enormous, "id">[] {
	let { tiles } = room;
	let at = (column: number, row: number) => tiles[row]?.[column] ?? "#";
	let isWall = (column: number, foot: number) =>
		[0, 1, 2].every((up) => at(column, foot - up) === "#") && at(column, foot + 1) !== "#";
	let stretches: Omit<Enormous, "id">[] = [];
	for (let foot = 2; foot < tiles.length - 1; foot++) {
		let first: number | null = null;
		for (let column = 1; column < tiles[foot]!.length; column++) {
			let isJamb = [-1, 1].some((step) => at(column + step, foot) !== "#");
			let isPlain = isWall(column, foot) && !isJamb && !isTaken(room, column, foot);
			if (isPlain) first ??= column;
			if (isPlain || first === null) continue;
			stretches.push({ column: first, row: foot - 2, columns: column - first, rows: 3 });
			first = null;
		}
	}
	return stretches;
}

/** The tiles of the box of the sleeper its shut eye is in, which have to be under ice for it to be recognized. */
const EYE = [
	{ column: 1, row: 1 },
	{ column: 2, row: 1 },
	{ column: 1, row: 2 },
	{ column: 2, row: 2 },
] as const;

/** The boxes of a room with ice over the eye of the sleeper and over enough of the rest of it. */
function icesOf({ world }: MaybeWorld, columns: number, rows: number): Omit<Enormous, "id">[] {
	let ground = world?.bed ?? world?.ground ?? [];
	let boxes: Omit<Enormous, "id">[] = [];
	for (let row = 3; row + rows < ground.length; row++) {
		for (let column = 1; column + columns < ground[0]!.length; column++) {
			let lines = ground.slice(row, row + rows).map((line) => line.slice(column, column + columns));
			let ice = lines.join("").split("i").length - 1;
			let isFaceSeen = EYE.every((one) => lines[one.row]![one.column] === "i");
			if (isFaceSeen && ice >= ENORMOUS.ice) boxes.push({ column, row, columns, rows });
		}
	}
	return boxes;
}

/** Where an enormous thing goes in a room, or null when it does not fit. */
export function placeEnormous(
	id: EnormousId,
	room: MaybeWorld,
	random: SeededRandom,
): Enormous | null {
	let { columns, goesOn, isUnderIce, rows } = ENORMOUS_SIZES[id];
	if (isUnderIce) {
		let boxes = icesOf(room, columns, rows);
		return boxes.length === 0 ? null : { id, ...random.pick(boxes) };
	}
	let least = goesOn ? ENORMOUS.span : columns;
	let stretches = stretchesOf(room).filter((one) => one.columns >= least);
	if (stretches.length === 0) return null;
	let stretch = random.pick(stretches);
	if (goesOn) return { id, ...stretch };
	return {
		id,
		...stretch,
		column: stretch.column + random.int(0, stretch.columns - columns),
		columns,
	};
}

/** Whether a room has something enormous, which leaves it without any other decoration. */
export function hasEnormous({ world }: MaybeWorld): boolean {
	return world?.enormous !== undefined;
}

/** Whether a room may have one: no other decoration, nothing built into its far wall, and neither stairs nor way in. */
function isOpenTo({ fixtures, id, world }: MaybeWorld): boolean {
	if (world === undefined || id === 0 || !KINDS.has(world.kind)) return false;
	let isDecorated = world.adorned === true || "idols" in world || "oddity" in world;
	let hasStairs = fixtures.some(({ kind }) => kind === "stairs-down" || kind === "stairs-up");
	return !isDecorated && !hasStairs && !WALLED.has(world.style);
}

/**
 * The floors of the stratum a floor is in that try to have one, each with its thing: one in each half of the ones that
 * can, and never the same.
 */
export function enormousFloors(
	seed: number,
	floor: number,
	world: Charted,
): { floor: number; id: EnormousId }[] {
	let { from, id, to } = stratumOf(seed, floor, world);
	let random = createRandom(seed).derive(`enormous-${from}`);
	let things: ReadonlyArray<EnormousId> = random.shuffle(ENORMOUS_OF[id]);
	let floors = Array.from({ length: to - from + 1 }, (_, index) => from + index).filter(
		(one) =>
			one > 1 &&
			!isCity(one) &&
			!hasBoss(one) &&
			!hasSafeZone(one) &&
			!WALLED.has(stratumOf(seed, one, world).style),
	);
	let half = Math.ceil(floors.length / 2);
	return [floors.slice(0, half), floors.slice(half)].map((part, index) => ({
		floor: random.pick(part),
		id: things[index]!,
	}));
}

/**
 * Leaves the enormous thing of a finished floor, on the few that have one, in a room where it fits. It comes from a
 * stream of its own, after everything else is in place.
 */
export function leaveEnormous(
	seed: number,
	{ floor, world }: { floor: number; world: Charted },
	rooms: ReadonlyArray<MaybeWorld>,
): void {
	let chosen = enormousFloors(seed, floor, world).find((one) => one.floor === floor);
	if (chosen === undefined) return;
	let random = createRandom(seed).derive(`enormous-room-${floor}`);
	let others = ENORMOUS_OF[stratumOf(seed, floor, world).id].filter((id) => id !== chosen.id);
	for (let id of [chosen.id, ...others]) {
		for (let room of random.shuffle(rooms.filter(isOpenTo))) {
			let placed = placeEnormous(id, room, random);
			if (placed === null) continue;
			room.world!.enormous = placed;
			return;
		}
	}
}
