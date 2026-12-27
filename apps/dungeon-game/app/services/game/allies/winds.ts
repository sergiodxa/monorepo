/**
 * What an ally of wind does with whatever flies near it: every shot of a foe turns aside before it reaches
 * anybody, and goes back at the foes once its spell has learned to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Arrow } from "../types";

import { directionTo } from "../combat";
import { isBeaten, isDodging, isUnseen } from "../foes/state";

import type { Ally } from "./state";

import { hitFoe } from "./hits";
import { hasEffect } from "./state";

/** How far to a side a shot turns, in radians, and how close one that goes back passes to a foe to hit. */
const TURNS = { aside: 1.35, touches: 11 } as const;

/**
 * Turns a shot of a foe that comes at an ally of wind or passes by it, once. One that flies away from the
 * ally goes on as it was.
 */
export function turnAside(game: Game, arrow: Arrow): void {
	if (arrow.turned !== undefined || arrow.returned) return;
	let { velocity, x, y } = arrow;
	let ally = game.allies.find((one): one is Ally => {
		let { turns } = one.form;
		let [dx, dy] = [one.x - x, one.y - 4 - y];
		if (turns === undefined || one.mate !== null || one.action.kind === "rise") return false;
		return Math.hypot(dx, dy) <= turns.near && dx * velocity.x + dy * velocity.y > 0;
	});
	if (ally === undefined) return;
	let goesBack = hasEffect(ally, "reflect");
	let side = velocity.x * (ally.y - 4 - y) - velocity.y * (ally.x - x) > 0 ? -1 : 1;
	let turn = goesBack ? Math.PI : TURNS.aside * side;
	let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	arrow.velocity = {
		x: velocity.x * cos - velocity.y * sin,
		y: velocity.x * sin + velocity.y * cos,
	};
	arrow.turned = { by: ally, goesBack };
	game.emit("ally-turned", { x, y }, { ally: ally.kind });
}

/**
 * Lands a shot that an ally sent back on the foe it meets, as a hit of the ally's. Answers whether it is
 * still in the air; one only turned aside passes by everybody.
 */
export function flyTurned(game: Game, { turned, velocity, x, y }: Arrow): boolean {
	if (turned === undefined || !turned.goesBack) return true;
	let foe = game.room.foes.find(
		(one) =>
			!isBeaten(one) &&
			!isUnseen(one) &&
			!isDodging(one) &&
			Math.hypot(one.x - x, one.y - 4 - y) < TURNS.touches,
	);
	if (foe === undefined) return true;
	let { by } = turned;
	let share = by.form.turns?.share ?? 0;
	hitFoe(game, by, foe, { direction: directionTo({ x: 0, y: 0 }, velocity), share });
	return false;
}
