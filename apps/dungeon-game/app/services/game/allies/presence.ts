/**
 * What an ally does by being there, with no blow: it finds the foes that hide near it, and what its aura
 * gives the character and takes from whoever comes close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Vector } from "../types";

import { mindOf } from "../foes/mind";
import { isAwake, isBeaten, isUnseen } from "../foes/state";
import { breathe } from "../strikes";
import { slow } from "../weapons/effects";

import type { AuraNumbers } from "./ally";
import type { Ally } from "./state";

import { ALLY_EFFECTS, ALONE } from "./balance";
import { ALLIES } from "./kinds/index";
import { auraOn, hasEffect } from "./state";

/** Whether two points are within a distance. */
function isWithin(one: Vector, other: Vector, far: number): boolean {
	return Math.hypot(one.x - other.x, one.y - other.y) <= far;
}

/**
 * Brings the foes that lie in wait near an ally into sight. They stay as they were, so one that has noticed
 * nobody can still be surprised; one that dived to attack comes out by itself.
 */
function find(game: Game, ally: Ally, far: number): void {
	for (let foe of game.room.foes) {
		let isWaiting = foe.action.kind === "idle" || foe.action.kind === "hunt";
		if (!isUnseen(foe) || !isWaiting || !isWithin(ally, foe, far)) continue;
		mindOf(foe).hidden = false;
		game.emit("emerged", foe);
	}
}

/**
 * Gives the character and the others of the branch what an aura returns, life only while the character fights
 * with them, and slows the awake foes inside it once its spell does.
 */
function radiate(game: Game, ally: Ally, aura: AuraNumbers, seconds: number): void {
	let { mana, slow: lasts, stamina } = ALLY_EFFECTS.aura;
	if (isWithin(ally, game.hero, aura.radius)) {
		game.magic.restore(aura.mana * (hasEffect(ally, "mana") ? mana : 1) * seconds);
		if (hasEffect(ally, "stamina")) breathe(game, stamina * seconds);
	}
	let isMending = game.leftAlone < ALONE.grace;
	for (let other of isMending ? game.allies : []) {
		if (auraOn(game, other).includes(ally))
			other.life = Math.min(1, other.life + aura.mends * seconds);
	}
	if (!hasEffect(ally, "slow")) return;
	for (let foe of game.room.foes) {
		if (isAwake(foe) && !isBeaten(foe) && isWithin(ally, foe, aura.slows)) slow(foe, lasts);
	}
}

/** Runs for a step what an ally that has risen does by being there. */
export function stepPresence(game: Game, ally: Ally, seconds: number): void {
	if (ally.action.kind === "rise") return;
	let { aura, finds } = ALLIES[ally.kind];
	if (finds !== undefined) find(game, ally, finds);
	if (aura !== undefined) radiate(game, ally, aura, seconds);
}
