/**
 * The core: the spring that never stops, the ánimas that travel to it along the dug tiles, and the pace at
 * which it turns them into éter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { State } from "./state";
import type { Anima, Point } from "./types";

import { ANIMA, CONVERT_EVERY, STARVED } from "./balance";
import { bottomOf, springEvery } from "./depth";
import { centerOf, gainEther, steps, tileOf } from "./state";
import { STEPS_PER_SECOND } from "./types";

/** How far from the middle of the core waiting ánimas float, and the angle between one and the next. */
const RING = { radius: 0.42, turn: 2.4 } as const;

/** Moves an ánima toward a point, and answers whether it got there. */
function drift(anima: Anima, to: Point): boolean {
	let dx = to.x - anima.x;
	let dy = to.y - anima.y;
	let left = Math.hypot(dx, dy);
	let stride = ANIMA.speed / STEPS_PER_SECOND;
	if (left <= stride) {
		anima.x = to.x;
		anima.y = to.y;
		return true;
	}
	anima.x += (dx / left) * stride;
	anima.y += (dy / left) * stride;
	return false;
}

/** The next point on an ánima's way: the middle of the next tile, or its place around the core or the last stairs. */
function nextPoint(state: State, anima: Anima, turn: number): Point {
	let here = tileOf(state, anima);
	let bottom = bottomOf(state);
	let core = centerOf(state, bottom);
	if (here === bottom) {
		let angle = turn * RING.turn;
		return { x: core.x + Math.cos(angle) * RING.radius, y: core.y + Math.sin(angle) * RING.radius };
	}
	let [next] = state.paths.closer(here, bottom);
	return next === undefined ? core : centerOf(state, next);
}

/** Takes an ánima along the stairs when its way goes through them, and answers whether it was at them. */
function takeStairs(state: State, anima: Anima): boolean {
	let here = tileOf(state, anima);
	let [next] = state.paths.closer(here, bottomOf(state));
	if (next === undefined || !state.paths.isStairs(here, next)) return false;
	if (drift(anima, centerOf(state, here))) Object.assign(anima, centerOf(state, next));
	return true;
}

/** Moves every ánima, and lets those who arrive wait for their turn. */
export function moveAnimas(state: State): void {
	for (let anima of state.world.animas) {
		if (takeStairs(state, anima)) continue;
		let isThere = drift(anima, nextPoint(state, anima, Number(anima.id.slice(1))));
		if (anima.waiting || !isThere || tileOf(state, anima) !== state.core) continue;
		anima.waiting = true;
		state.fallen.delete(anima.id);
	}
}

/** Gives what the spring brings, and turns the ánima that has waited longest once the core is free. */
export function runCore(state: State): void {
	let { world } = state;
	state.spring -= 1;
	if (state.spring <= 0) {
		state.spring = springEvery(state);
		gainEther(state, 1);
	}
	if (state.convert > 0) state.convert -= 1;
	let waiting = world.animas.find((anima) => anima.waiting);
	if (waiting && state.convert === 0) {
		state.convert = steps(CONVERT_EVERY);
		world.animas = world.animas.filter((anima) => anima !== waiting);
		gainEther(state, waiting.ether);
		state.events.push({ type: "converted", ether: waiting.ether });
	}
	if (state.starved && world.ether >= STARVED.until) state.starved = false;
}
