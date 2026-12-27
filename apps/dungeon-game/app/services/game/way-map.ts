/**
 * The ways around what stands in a room: from every tile, the next one on the shortest line to a goal. A room
 * keeps the ones it was asked for, since foes, companions and neighbors ask for the same one step after step,
 * and draws them again once a pillar breaks or its floor changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MaybeWorld } from "./world/geometry";

import { isSolid, sizeOf, STEPS } from "./floor";

/** The tile that comes after each one on the way to a goal, or {@link NOWHERE}, by index along the rows. */
type WayMap = Int32Array;

/** What a tile without a way to the goal holds. */
const NOWHERE = -1;

/** The most goals a room keeps, enough for everyone in one to have their own. */
const MOST = 32;

/** The steps to the tiles around one, in the order that settles which of two equal ways is taken. */
const WAYS = Object.values(STEPS);

/** The ways of a room, good while its rows are the ones they were drawn from. */
interface Drawn {
	rows: string[];
	toGoal: Map<number, WayMap>;
}

/** The ways of each room, for as long as the room itself lasts. */
const DRAWN = new WeakMap<MaybeWorld, Drawn>();

/** Whether a room still has the walls and the ground its ways were drawn from. */
function isCurrent({ rows }: Drawn, { tiles, world }: MaybeWorld): boolean {
	let ground = world?.ground ?? [];
	if (rows.length !== tiles.length + ground.length) return false;
	for (let row = 0; row < tiles.length; row++) if (rows[row] !== tiles[row]) return false;
	for (let row = 0; row < ground.length; row++) {
		if (rows[tiles.length + row] !== ground[row]) return false;
	}
	return true;
}

/** The ways a room keeps, started over when something in it changed. */
function drawnOf(room: MaybeWorld): Drawn {
	let known = DRAWN.get(room);
	if (known !== undefined && isCurrent(known, room)) return known;
	let drawn: Drawn = { rows: [...room.tiles, ...(room.world?.ground ?? [])], toGoal: new Map() };
	DRAWN.set(room, drawn);
	return drawn;
}

/** Draws the ways to a goal, spreading from it. The first line to touch a tile is the way from there. */
function draw(
	room: MaybeWorld,
	goal: number,
	standingOn: (column: number, row: number) => { x: number; y: number },
): WayMap {
	let { columns, rows } = sizeOf(room);
	let ways: WayMap = new Int32Array(columns * rows).fill(NOWHERE);
	let reached = new Set([goal]);
	for (let tile of reached) {
		let above = Math.floor(tile / columns);
		for (let { x, y } of WAYS) {
			let next = tile + y * columns + x;
			if (next < 0 || next >= ways.length) continue;
			if (ways[next] === NOWHERE) ways[next] = tile;
			if (reached.has(next)) continue;
			let row = Math.floor(next / columns);
			if (y === 0 && row !== above) continue;
			let spot = standingOn(next % columns, row);
			if (!isSolid(room, spot.x, spot.y)) reached.add(next);
		}
	}
	return ways;
}

/**
 * The tile to go to from another on the shortest line of free tiles to a goal, or null when none leads there.
 * Tiles count along the rows, and `standingOn` says where a figure stands on one.
 */
export function nextTile(
	room: MaybeWorld,
	from: number,
	goal: number,
	standingOn: (column: number, row: number) => { x: number; y: number },
): number | null {
	let { toGoal } = drawnOf(room);
	let ways = toGoal.get(goal);
	if (ways === undefined) {
		if (toGoal.size >= MOST) toGoal.clear();
		ways = draw(room, goal, standingOn);
		toGoal.set(goal, ways);
	}
	let next = ways[from]!;
	return next === NOWHERE ? null : next;
}
