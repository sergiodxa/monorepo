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
import type { HitEffects } from "../weapons/effects";

import { quarryOf } from "../allies/state";
import { PUSH } from "../balance";
import { inArc } from "../combat";
import { MAGIC_DAMAGE_TYPES } from "../damage";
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
import { powerWith } from "./using";

/** The element behind each thing a hit leaves on the character. The poison of the dungeon is of the dark. */
const LEFT_BY = { burn: "fire", slow: "ice", soak: "water", poison: "darkness" } as const;

/** What can stay on the character after a hit. */
type Lasting = keyof typeof LEFT_BY;

/** The part of a hit that tells its element. */
interface Elemental {
	damage?: string;
	effects?: HitEffects;
}

/** The elements of a hit, by what it hurts with and by what it leaves; a plain blow has none. */
function elementsOf({ damage, effects = {} }: Elemental): MagicDamageType[] {
	let own = MAGIC_DAMAGE_TYPES.filter((type) => type === damage);
	let left = (Object.keys(LEFT_BY) as Lasting[]).filter((name) => (effects[name] ?? 0) > 0);
	return [...own, ...left.map((name) => LEFT_BY[name])];
}

/** The element the shield in use holds, or null while it holds none. */
export function heldElement({ hero, progress }: Pick<Game, "hero" | "progress">) {
	return powerWith(progress.gear, "holdsElement") === null ? null : featsOf(hero).element;
}

/** Whether a hit is of the element the shield holds. */
export function isElementHeld(game: Game, hit: Elemental): boolean {
	let held = heldElement(game);
	return held !== null && elementsOf(hit).includes(held);
}

/** Has the shield take the element of a hit just blocked, in the place of the one it held. */
export function holdElement(game: Game, hit: Elemental): void {
	if (powerWith(game.progress.gear, "holdsElement") === null || isElementHeld(game, hit)) return;
	let [element] = elementsOf(hit);
	if (element === undefined) return;
	featsOf(game.hero).element = element;
	game.emit("warded", game.hero);
}

/** What a hit leaves on the character without what comes from the element the shield holds. */
export function withoutElement(game: Game, effects: HitEffects = {}): HitEffects {
	let held = heldElement(game);
	let kept = { ...effects };
	for (let name of Object.keys(LEFT_BY) as Lasting[]) {
		if (LEFT_BY[name] === held) delete kept[name];
	}
	return kept;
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
