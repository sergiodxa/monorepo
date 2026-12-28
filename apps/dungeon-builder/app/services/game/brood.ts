/**
 * The goblins a nest raises by itself. A larger room keeps more of them, and nobody is born while there are
 * adventurers close, so a nest is defended before it is refilled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Guard, State } from "./state";
import type { Brood } from "./types";

import { BROOD } from "./balance";
import { isEnd, isSameFloor } from "./depth";
import { isStoodOn } from "./floor";
import { defendedAround, summon } from "./monsters";
import { isWalkable } from "./paths";
import { steps, tileOf } from "./state";

/** How far from its nest a raised goblin may have its post. */
const POSTS_WITHIN = 2;

/** The living goblins a nest raised. */
function raisedAt(state: State, nest: number): Guard[] {
	return state.world.monsters.filter((guard) => guard.nest && tileOf(state, guard.nest) === nest);
}

/** Starts the count of a nest with room for more, and drops the one of a nest that is full. */
function settle(brood: Brood): void {
	if (brood.living >= brood.most) brood.next = null;
	else brood.next ??= steps(BROOD.every);
}

/** Measures again what each nest keeps, and lets go of the goblins whose nest is gone. */
export function syncBroods(state: State): void {
	let { world } = state;
	for (let guard of world.monsters) {
		if (guard.nest && !state.nests.includes(tileOf(state, guard.nest))) guard.nest = null;
	}
	for (let nest of state.nests) {
		let piece = world.tiles[nest]?.piece;
		if (!piece) continue;
		piece.brood ??= { living: 0, most: 0, next: null };
		piece.brood.living = raisedAt(state, nest).length;
		piece.brood.most = Math.floor((piece.space + 1) / BROOD.tiles);
		settle(piece.brood);
	}
}

/** Whether an adventurer is as close to a nest as its monsters defend. */
function isThreatened(state: State, nest: number): boolean {
	let around = defendedAround(state, nest);
	return state.world.adventurers.some(
		(visitor) =>
			isSameFloor(tileOf(state, visitor), nest) &&
			state.paths.between(tileOf(state, visitor), nest) <= around,
	);
}

/** Whether a goblin of a nest can stand on a tile without getting in the way of the door or the core. */
function isFit(state: State, tile: number): boolean {
	return !isEnd(state, tile) && isWalkable(state.world.tiles[tile]);
}

/** The tile around a nest that the fewest of its goblins have as their post. */
function choosePost(state: State, nest: number, born: number): number {
	let taken = raisedAt(state, nest).map((guard) => guard.post);
	let best = born;
	let fewest = Number.POSITIVE_INFINITY;
	for (let [tile, distance] of state.paths.to(nest).entries()) {
		if (distance < 1 || distance > POSTS_WITHIN || !isSameFloor(tile, nest)) continue;
		if (!isFit(state, tile)) continue;
		let count = taken.filter((post) => post === tile).length;
		if (count >= fewest) continue;
		fewest = count;
		best = tile;
	}
	return best;
}

/** Brings a goblin beside its nest, and answers whether there was a free tile for it. */
function bear(state: State, nest: number): boolean {
	let tile = state.paths.beside(nest).find((one) => isFit(state, one) && !isStoodOn(state, one));
	if (tile === undefined) return false;
	let post = choosePost(state, nest, tile);
	let goblin = summon(state, "goblin", tile);
	let { width } = state.world;
	goblin.nest = { x: nest % width, y: Math.floor(nest / width) };
	goblin.raised = true;
	goblin.post = post;
	state.events.push({ type: "born", monster: goblin.id, at: { x: goblin.x, y: goblin.y } });
	return true;
}

/** Passes one step for every nest that is raising a goblin. */
export function raiseBroods(state: State): void {
	for (let nest of state.nests) {
		let brood = state.world.tiles[nest]?.piece?.brood;
		if (!brood) continue;
		brood.living = raisedAt(state, nest).length;
		settle(brood);
		if (brood.next === null || isThreatened(state, nest)) continue;
		if (brood.next > 0) brood.next -= 1;
		if (brood.next > 0 || !bear(state, nest)) continue;
		brood.living += 1;
		brood.next = null;
		settle(brood);
	}
}
