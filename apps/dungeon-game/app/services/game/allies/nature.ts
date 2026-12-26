/**
 * What the beings of an element do all the time by their own nature, besides their blows: the embers fire
 * leaves behind. None of it needs a signal, since foes only have to step away from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { isBoss } from "../foes/bosses";
import { isAwake, isBeaten, isUnseen } from "../foes/state";
import { isLeftToHero } from "../growth/missions";
import { burn } from "../weapons/effects";

import type { TrailNumbers } from "./ally";
import type { Ally } from "./state";

import { ALLIES } from "./kinds/index";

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

/** Runs the nature of an ally for a step, once it has risen. */
export function stepNature(game: Game, ally: Ally, seconds: number): void {
	if (ally.action.kind === "rise") return;
	let { trail } = ALLIES[ally.kind];
	if (trail !== undefined) smoulder(game, ally, trail, seconds);
}
