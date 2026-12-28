/**
 * The steps of an ally that ring: while there is a fight around, every few of them open a ring that hurts a little
 * and stuns whoever fights near. Between two of its shots, the ally trots up to its foe and back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe } from "../types";

import { directionTo } from "../combat";

import type { HoofNumbers } from "./ally";
import type { Ally } from "./state";

import { hitFoe } from "./hits";
import { foesAround, spreadOf } from "./presence";
import { distanceOf, walk } from "./walking";

/** What is kept of the steps of an ally. */
interface Steps {
	/** The pixels it had walked at its last ring, and its seconds in the room. */
	walked: number;
	time: number;
	/** When each foe can be stunned again. */
	next: WeakMap<Foe, number>;
}

const STEPS = new WeakMap<Ally, Steps>();

/** The share of a rest an ally spends on its way to a foe, before it trots back. */
const COMING = 0.55;

/** Rings with the steps an ally has walked, on each foe only every so often. */
export function trample(game: Game, ally: Ally, hooves: HoofNumbers, seconds: number): void {
	let steps = STEPS.get(ally) ?? { walked: ally.walked, time: 0, next: new WeakMap() };
	STEPS.set(ally, steps);
	steps.time += seconds;
	if (ally.walked - steps.walked < hooves.apart) return;
	steps.walked = ally.walked;
	let radius = spreadOf(ally, hooves);
	if (foesAround(game, ally, radius * 2).length === 0) return;
	game.emit("ally-step", ally, { ally: ally.kind, radius });
	for (let foe of foesAround(game, ally, radius)) {
		if (steps.time < (steps.next.get(foe) ?? 0)) continue;
		steps.next.set(foe, steps.time + hooves.again);
		let { share, stun } = hooves;
		hitFoe(game, ally, foe, { direction: directionTo(ally, foe), share, stun });
	}
}

/** Trots to the foe an ally fights and back, by how much of its rest has passed. */
export function trot(game: Game, ally: Ally, { near }: HoofNumbers, seconds: number): void {
	let { action, form, target } = ally;
	if (target === null || !game.room.foes.includes(target)) return;
	let isComing = action.time < form.rest * COMING;
	if (isComing && distanceOf(ally, target) <= near) return;
	let [from, to] = isComing ? [ally, target] : [target, ally];
	let way = directionTo(from, to);
	if (walk(game, ally, way, form.speed, seconds))
		walk(game, ally, { x: -way.y, y: way.x }, form.speed, seconds);
}
