/**
 * What the beings of an element do all the time by their own nature, besides their blows: the embers fire
 * leaves behind, the cold around ice and the wind that gathers foes. None of it needs a signal, since foes only have to step away from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo } from "../combat";
import { isBoss } from "../foes/bosses";
import { isAwake, isBeaten, isUnseen, swayOf } from "../foes/state";
import { isLeftToHero } from "../growth/missions";
import { move } from "../movement";
import { burn, slow } from "../weapons/effects";

import type { ChillNumbers, GatherNumbers, TrailNumbers } from "./ally";
import type { Ally } from "./state";

import { ALLIES } from "./kinds/index";
import { hasEffect } from "./state";

/** The foes that fight within a distance of a point, for what reaches them with no blow. */
function foesAround(game: Game, { x, y }: Vector, radius: number): Foe[] {
	return game.room.foes.filter(
		(foe) =>
			isAwake(foe) &&
			!isBeaten(foe) &&
			!isUnseen(foe) &&
			foe.isDummy !== true &&
			!isLeftToHero(game, foe) &&
			Math.hypot(foe.x - x, foe.y - y) <= radius,
	);
}

/**
 * Leaves an ember every few steps, sets whoever stands on one on fire, and puts the old ones out. Bosses
 * walk over them unharmed, as they shrug off every flame an ally feeds.
 */
function smoulder(
	game: Game,
	ally: Ally,
	{ apart, burns, lasts, radius }: TrailNumbers,
	seconds: number,
): void {
	for (let ember of ally.embers) ember.time += seconds;
	ally.embers = ally.embers.filter(({ time }) => time < lasts);
	let last = ally.embers.at(-1);
	if (last === undefined || Math.hypot(last.x - ally.x, last.y - ally.y) >= apart)
		ally.embers.push({ x: ally.x, y: ally.y, time: 0 });
	for (let ember of ally.embers) {
		for (let foe of foesAround(game, ember, radius)) if (!isBoss(foe.species)) burn(foe, burns);
	}
}

/** How far the cold or the wind of an ally reaches, by what its spell has learned. */
export function spreadOf(
	ally: Pick<Ally, "kind" | "level">,
	{ radius, wider }: ChillNumbers | GatherNumbers,
): number {
	return hasEffect(ally, "reach") ? wider : radius;
}

/**
 * Drags the foes around an ally to it while it signals its blow, each as much as it gives in to the wind,
 * so the blow finds them all together.
 */
function gather(game: Game, ally: Ally, wind: GatherNumbers, seconds: number): void {
	for (let foe of foesAround(game, ally, spreadOf(ally, wind))) {
		let left = Math.hypot(foe.x - ally.x, foe.y - ally.y) - wind.eye;
		if (left <= 0) continue;
		let far = Math.min(left, wind.pulls * swayOf(foe) * seconds);
		let way = directionTo(foe, ally);
		move(game.room, foe, { x: way.x * far, y: way.y * far }, { foe: true });
	}
}

/** Runs the nature of an ally for a step, once it has risen. */
export function stepNature(game: Game, ally: Ally, seconds: number): void {
	if (ally.action.kind === "rise") return;
	let { chill, gathers, trail } = ALLIES[ally.kind];
	if (trail !== undefined) smoulder(game, ally, trail, seconds);
	if (gathers !== undefined && ally.action.kind === "windup") gather(game, ally, gathers, seconds);
	if (chill === undefined) return;
	for (let foe of foesAround(game, ally, spreadOf(ally, chill))) slow(foe, chill.slows);
}
