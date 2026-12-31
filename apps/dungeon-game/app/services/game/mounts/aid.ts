/**
 * What some animals do for their rider in a fight, by themselves and only while they are ridden: the smell of the skunk
 * and the push of the boar. Both only move foes away, and neither wakes anybody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { SpellEffect } from "../magic/spells";
import type { Foe, HeroAction } from "../types";

import { directionTo } from "../combat";
import { scare } from "../foes/fear";
import { isAwake, isBeaten, isUnseen } from "../foes/state";
import { isGreat } from "../foes/stray";
import { isSteady } from "../foes/traits";
import { TERROR } from "../magic/branches/war/balance";
import { push } from "../weapons/effects";

import { REEK, SHOVE, TRAITS } from "./balance";
import { riddenBy } from "./riding";

/** The foes each dodge of a boar already pushed, so one reaches each of them once. */
const PUSHED = new WeakMap<HeroAction, Set<Foe>>();

/** The smell has none of what a spell of fear can add. */
const UNAIDED: ReadonlySet<SpellEffect> = new Set<SpellEffect>();

/** The awake foes near the character that an animal can move: the great ones, and whoever stands firm, stay. */
function movable({ hero, room }: Game, near: number): Foe[] {
	return room.foes.filter((foe) => {
		if (!isAwake(foe) || isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) return false;
		if (isGreat(foe) || isSteady(foe)) return false;
		return Math.hypot(foe.x - hero.x, foe.y - hero.y) <= near;
	});
}

/** Lets the smell of a skunk out as a hit reaches its rider, which common foes run from for a moment. */
export function reek(game: Game): void {
	let mount = riddenBy(game.hero);
	if (mount === null || TRAITS[mount.kind].aid !== "reek" || mount.reek > 0) return;
	mount.reek = REEK.rest;
	for (let foe of movable(game, REEK.radius)) {
		scare(foe, { effects: UNAIDED, lasts: REEK.time / TERROR.time });
	}
	game.emit("mount-reeked", game.hero);
}

/** Pushes aside whoever a dodge of a boar passes by. */
export function shoveAside(game: Game, action: HeroAction): void {
	let mount = riddenBy(game.hero);
	if (mount === null || TRAITS[mount.kind].aid !== "shove") return;
	let pushed = PUSHED.get(action) ?? new Set<Foe>();
	PUSHED.set(action, pushed);
	for (let foe of movable(game, SHOVE.near)) {
		if (pushed.has(foe)) continue;
		pushed.add(foe);
		push(foe, directionTo(game.hero, foe), SHOVE.speed);
		game.emit("mount-bumped", foe);
	}
}
