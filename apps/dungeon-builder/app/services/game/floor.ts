/**
 * The floor as the player builds it: where the pieces are, how large each room is, and whether the way from
 * the entrance to the core is open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { State } from "./state";
import type { Tile } from "./types";

import { LARGEST_ROOM } from "./balance";
import { syncBroods } from "./brood";
import { bottomOf, joinFloors } from "./depth";
import { bodies, tileOf } from "./state";

/** Whether a tile belongs to a room, which takes four dug tiles in a square. A corridor is one tile wide. */
function isRoomy(tiles: readonly Tile[], index: number, width: number): boolean {
	let x = index % width;
	let dug = (dx: number, dy: number) =>
		x + dx >= 0 && x + dx < width && tiles[index + dy * width + dx]?.ground === "floor";
	for (let dx of [-1, 1]) {
		for (let dy of [-1, 1]) {
			if (dug(dx, 0) && dug(0, dy) && dug(dx, dy)) return true;
		}
	}
	return false;
}

/**
 * The size of the room of each chest and nest. Open floor belongs to the piece closest to it, so rooms joined
 * by a passage stay apart and pieces in one room share it. A room has at least one tile.
 */
function measureRooms(state: State, centers: readonly number[]): Map<number, number> {
	let { tiles, width } = state.world;
	let sizes = new Map(centers.map((center) => [center, 0]));
	let owners = new Map(centers.map((center) => [center, center]));
	for (let [index, owner] of owners) {
		if (!isRoomy(tiles, index, width)) continue;
		for (let beside of state.paths.beside(index)) {
			if (owners.has(beside) || tiles[beside]?.ground !== "floor") continue;
			if (!isRoomy(tiles, beside, width)) continue;
			owners.set(beside, owner);
			sizes.set(owner, (sizes.get(owner) ?? 0) + 1);
		}
	}
	return new Map(
		[...sizes].map(([center, size]) => [center, Math.max(1, Math.min(LARGEST_ROOM, size))]),
	);
}

/** Brings up to date everything that depends on the tiles. Call it after changing one. */
export function refreshFloor(state: State): void {
	let { world, paths } = state;
	paths.refresh();
	state.chests = [];
	state.nests = [];
	state.traps = [];
	for (let [index, tile] of world.tiles.entries()) {
		if (!tile.piece) continue;
		if (tile.piece.id === "chest") state.chests.push(index);
		else if (tile.piece.id === "nest") state.nests.push(index);
		else state.traps.push(index);
	}
	for (let [index, size] of measureRooms(state, [...state.chests, ...state.nests])) {
		let piece = world.tiles[index]?.piece;
		if (piece) piece.space = size;
	}
	syncBroods(state);
	joinFloors(state);
}

/**
 * Whether closing a tile would shut the open way down, or leave somebody apart from the entrance or the
 * core they can reach now.
 */
export function wouldBlock(state: State, tile: number): boolean {
	let { world, paths } = state;
	let places = [...bodies(state), ...world.animas].map((one) => tileOf(state, one));
	let bottom = bottomOf(state);
	for (let start of [state.entrance, state.core]) {
		let now = paths.to(start);
		let then = paths.measure(start, tile);
		if (start === state.entrance && world.open && then[bottom] === -1) return true;
		if (places.some((place) => now[place] !== -1 && then[place] === -1)) return true;
	}
	return false;
}

/** Whether anything stands, lies or floats on a tile, or is about to. */
export function isOccupied(state: State, tile: number): boolean {
	let { world } = state;
	return (
		isStoodOn(state, tile) ||
		world.belongings.some((left) => tileOf(state, left) === tile) ||
		world.animas.some((anima) => tileOf(state, anima) === tile)
	);
}

/** Whether a figure is on a tile or stepping onto it. */
export function isStoodOn(state: State, tile: number): boolean {
	return bodies(state).some(
		(body) => tileOf(state, body) === tile || tileOf(state, { x: body.toX, y: body.toY }) === tile,
	);
}
