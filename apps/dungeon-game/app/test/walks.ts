/**
 * Walks every floor of a playthrough the way feet do and writes down what a character could not reach: a door, some
 * stairs, a chest or whatever else is used, a foe on foot, or floor nobody can get to. The check of many seeds and
 * the test that keeps a smaller one both read it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Side } from "../services/game/types";
import type { MaybeWorld } from "../services/game/world/geometry";

import { furnishFloor } from "../services/game/floors";
import { isDeep, OPPOSITE, sizeOf, TILE } from "../services/game/world/geometry";
import { newWorld } from "../services/game/world/memory";

import { readyProgress } from "./game";

/** The tiles in the opening of a door, on the edge of its room. */
function openingOf({ tiles }: MaybeWorld, side: Side): number[] {
	let columns = tiles[0]!.length;
	let edge = Array.from(tiles.join("")).flatMap((sign, at) => {
		let [column, row] = [at % columns, Math.floor(at / columns)];
		let isThere = {
			up: row === 0,
			down: row === tiles.length - 1,
			left: column === 0,
			right: column === columns - 1,
		}[side];
		return isThere && sign === "." ? [at] : [];
	});
	return edge;
}

/** The tiles walked to from some others without being hurt. */
function walkFrom({ tiles, world }: MaybeWorld, from: ReadonlyArray<number>): Set<number> {
	let columns = tiles[0]!.length;
	let reached = new Set(from);
	for (let at of reached) {
		let beside = [at - columns, at + columns];
		if (at % columns > 0) beside.push(at - 1);
		if (at % columns < columns - 1) beside.push(at + 1);
		for (let next of beside) {
			let [column, row] = [next % columns, Math.floor(next / columns)];
			let ground = world?.ground[row]?.[column];
			if (tiles[row]?.[column] === "." && ground !== "^" && !isDeep(ground)) reached.add(next);
		}
	}
	return reached;
}

/** What is wrong inside one room. */
function problemsIn(room: MaybeWorld): string[] {
	let { doors, fixtures, foes, tiles, world } = room;
	let { columns } = sizeOf(room);
	let sides = Object.keys(doors) as Side[];
	let problems: string[] = [];
	let openings = sides.map((side) => ({ side, tiles: openingOf(room, side) }));
	for (let { side, tiles: opening } of openings) {
		if (opening.length !== 2) problems.push(`its door ${side} is ${opening.length} tiles wide`);
	}
	let [stairs] = fixtures;
	let besideStairs =
		Math.floor((stairs?.y ?? 0) / TILE + 1) * columns + Math.floor((stairs?.x ?? 0) / TILE);
	let start = openings[0]?.tiles ?? [besideStairs];
	let reached = walkFrom(room, start);
	for (let { side, tiles: opening } of openings) {
		if (!opening.every((at) => reached.has(at))) problems.push(`its door ${side} is cut off`);
	}
	/** Whether somebody can stand close enough to a point to use it. */
	let isNear = (x: number, y: number, far: number) =>
		[...reached].some((at) => {
			let [column, row] = [at % columns, Math.floor(at / columns)];
			return Math.hypot((column + 0.5) * TILE - x, (row + 0.5) * TILE - y) <= far;
		});
	for (let { kind, x, y } of [...fixtures, ...(world?.fixtures ?? [])]) {
		if (!isNear(x, y, 26)) problems.push(`its ${kind} is out of reach`);
	}
	for (let { species, x, y } of foes) {
		let [column, row] = [Math.floor(x / TILE), Math.floor((y - 3) / TILE)];
		if (tiles[row]?.[column] === "#") problems.push(`its ${species} is inside a wall`);
		else if (!isNear(x, y, 20)) problems.push(`its ${species} is out of reach`);
	}
	let columnsOf = (at: number) => `${at % columns} ${Math.floor(at / columns)}`;
	let lost = Array.from(tiles.join("")).flatMap((sign, at) => {
		let ground = world?.ground[Math.floor(at / columns)]?.[at % columns];
		let isDry = sign === "." && ground !== "^" && !isDeep(ground);
		return isDry && !reached.has(at) ? [at] : [];
	});
	if (lost.length > 0)
		problems.push(`${lost.length} tiles of floor are cut off, the first at ${columnsOf(lost[0]!)}`);
	return problems;
}

/** The rooms of a floor of a playthrough begun today, as the character finds them. */
export function roomsOn(seed: number, floor: number): MaybeWorld[] {
	return furnishFloor(seed, readyProgress({ world: newWorld({ seed, run: "walks" }) }), floor);
}

/** What is wrong with a floor of a playthrough begun today, each with the room it is in. */
export function problemsOn(seed: number, floor: number): string[] {
	let rooms = roomsOn(seed, floor);
	let problems = rooms.flatMap((room) => {
		let where = `seed ${seed} floor ${floor} room ${room.id} (${room.world?.kind} ${room.world?.style})`;
		return problemsIn(room).map((problem) => `${where}: ${problem}`);
	});
	let reached = new Set([0]);
	for (let id of reached) {
		for (let [side, next] of Object.entries(rooms[id]!.doors) as [Side, number][]) {
			reached.add(next);
			if (rooms[next]!.doors[OPPOSITE[side]] !== id)
				problems.push(
					`seed ${seed} floor ${floor} room ${id}: its door ${side} does not lead back`,
				);
		}
	}
	let apart = rooms.filter(({ id, world }) => !reached.has(id) && world?.kind !== "lair");
	for (let { id } of apart)
		problems.push(`seed ${seed} floor ${floor} room ${id}: no way leads to it`);
	return problems;
}
