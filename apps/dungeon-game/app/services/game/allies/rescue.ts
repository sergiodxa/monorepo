/**
 * How an ally looks after a character who is about to fall: it leaves its fight, goes to their side and stands
 * there until it has treated a wound. It does so once in each call, and only where the floor has not treated one
 * yet, as with the spell that heals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";

import { WOUNDS } from "../balance";
import { canMend, mend } from "../casting";
import { directionTo, facingOf } from "../combat";

import type { Ally } from "./state";

import { distanceOf, follow, turnTo } from "./walking";

/** Whether an ally has to go to the character: they are one wound from falling, and it can still treat one. */
export function isNeeded(game: Game, { form, hasRescued }: Ally): boolean {
	if (form.rescues === undefined || hasRescued) return false;
	return game.hero.wounds === WOUNDS - 1 && canMend(game);
}

/** Goes to the character with no thought for any foe, and begins to look after them once beside them. */
export function goTend(game: Game, ally: Ally, seconds: number): void {
	ally.target = null;
	if (distanceOf(ally, game.hero) > ally.form.rescues!.near) {
		follow(game, ally, seconds);
		return;
	}
	ally.stuck = 0;
	turnTo(ally, { kind: "tend", time: 0 });
}

/**
 * Looks after the character for a step. A character who walks away or no longer needs it sends the ally back to
 * what it was doing, with its help still to give.
 */
export function tendHero(game: Game, ally: Ally): void {
	let { hero } = game;
	let { near, takes, treats } = ally.form.rescues!;
	ally.facing = facingOf(directionTo(ally, hero));
	if (!isNeeded(game, ally) || distanceOf(ally, hero) > near * 2) {
		turnTo(ally, { kind: "free", time: 0 });
		return;
	}
	if (ally.action.time < takes) return;
	mend(game, treats);
	ally.hasRescued = true;
	game.emit("ally-mended", hero, { ally: ally.kind });
	turnTo(ally, { kind: "free", time: 0 });
}
