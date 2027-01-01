/**
 * What the mythic shields do that no other piece does: copies that stop a hit, a reflection that turns to stone, an
 * element held, blows seen before they come and a lunge. What each one weighs is in the balance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MagicDamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe, HeroAction, Vector } from "../types";

import { quarryOf } from "../allies/state";
import { PUSH } from "../balance";
import { inArc } from "../combat";
import { mindOf } from "../foes/mind";
import { bulkOf, isBeaten, isUnseen } from "../foes/state";
import { mirror } from "../foes/stone";
import { isGreat } from "../foes/stray";
import { isSteady, steadyAfter } from "../foes/traits";
import { move } from "../movement";
import { alert } from "../strikes";
import { push, stun } from "../weapons/effects";

import type { Answer } from "./powers";

import { featsOf } from "./feats";
import { heldElement } from "./resists";
import { powerWith } from "./using";

/** Has the shield take the element of a hit just blocked, in the place of the one it held. */
export function holdElement(game: Game, element: MagicDamageType | null): void {
	if (element === null || powerWith(game.progress.gear, "holdsElement") === null) return;
	if (heldElement(game) === element) return;
	featsOf(game.hero).element = element;
	game.emit("warded", game.hero);
}

/** Has one of the copies of the shield stop a hit, which spends it, and answers whether there was one. */
export function isCopied(game: Game): boolean {
	let feats = featsOf(game.hero);
	if (feats.copies === null) return false;
	feats.copies.left--;
	if (feats.copies.left === 0) feats.copies = null;
	game.emit("deflected", game.hero);
	return true;
}

/** Turns to stone the foes in front of the character. */
export function petrifyAhead(
	game: Game,
	{ arc, reach, ...lasts }: NonNullable<Answer["petrifies"]>,
): void {
	let { hero, room } = game;
	for (let foe of room.foes) {
		if (inArc(hero, foe, { facing: hero.facing, reach, arc }) && mirror(foe, lasts))
			game.emit("frozen", foe);
	}
}

/** What the shield that sees blows coming does now, or null while it is down. */
function foresightOf({ hero, progress }: Game) {
	return hero.guard === null ? null : powerWith(progress.gear, "foresees");
}

/** The pace at which a foe lives this step: slower while it prepares a blow for a character who sees it coming. */
export function foreseen(game: Game, foe: Foe): number {
	if (foe.action.kind !== "windup" || quarryOf(game, foe) !== game.hero) return 1;
	let sight = foresightOf(game);
	if (sight === null) return 1;
	let { hero } = game;
	if (Math.hypot(foe.x - hero.x, foe.y - hero.y) > sight.radius) return 1;
	return isGreat(foe) ? sight.great : sight.foes;
}

/** The pace at which something in the air comes this step: slower close to a character who sees it coming. */
export function foreseenShot(game: Game, { strong, x, y }: Vector & { strong?: boolean }): number {
	let sight = foresightOf(game);
	let { hero } = game;
	if (sight === null || Math.hypot(x - hero.x, y - hero.y) > sight.radius) return 1;
	return strong === true ? sight.great : sight.shots;
}

/** Moves the character behind the shield, throwing down whoever is in the way; a great foe stops them. */
export function stepRam(game: Game, action: HeroAction & { kind: "ram" }, seconds: number): void {
	let { hero, progress, room } = game;
	let rams = powerWith(progress.gear, "rams");
	if (rams === null || action.time >= rams.time) {
		hero.action = { kind: "free" };
		return;
	}
	let { direction, struck } = action;
	let far = rams.speed * game.effects.speed * seconds;
	move(room, hero, { x: direction.x * far, y: direction.y * far });
	for (let foe of room.foes) {
		if (struck.has(foe.id) || isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) continue;
		let [x, y] = [foe.x - hero.x, foe.y - hero.y];
		let isAhead = x * direction.x + y * direction.y > -4;
		if (!isAhead || Math.hypot(x, y) > Math.max(rams.near, bulkOf(foe))) continue;
		struck.add(foe.id);
		alert(game);
		game.emit("floored", foe);
		if (isGreat(foe)) {
			hero.action = { kind: "free" };
			return;
		}
		if (isSteady(foe)) continue;
		mindOf(foe).guarding = false;
		push(foe, direction, rams.push * PUSH);
		stun(foe, rams.stun);
		steadyAfter(foe, rams.stun);
	}
}
