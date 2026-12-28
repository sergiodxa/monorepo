/**
 * What an ally does by being there, besides its blows: the embers and the runes it leaves, the cold and the
 * wind around it, the light it lets go, what it gives whoever stands near, and the hidden foes it finds. None
 * of it needs a signal, since foes only have to step away from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo } from "../combat";
import { isBoss } from "../foes/bosses";
import { mindOf } from "../foes/mind";
import { isAwake, isBeaten, isUnseen, swayOf } from "../foes/state";
import { isLeftToHero } from "../growth/missions";
import { stepStandard } from "../magic/branches/war/fight";
import { move } from "../movement";
import { breathe } from "../strikes";
import { burn, slow } from "../weapons/effects";

import type {
	AuraNumbers,
	ChillNumbers,
	FlashNumbers,
	GatherNumbers,
	HoofNumbers,
	RuneNumbers,
	TendNumbers,
	TrailNumbers,
} from "./ally";
import type { Ally } from "./state";

import { ALLY_EFFECTS, ALONE } from "./balance";
import { burstAround, hitFoe } from "./hits";
import { auraOn, hasEffect } from "./state";

/** The foes that fight within a distance of a point, for what reaches them with no blow. */
export function foesAround(game: Game, { x, y }: Vector, radius: number): Foe[] {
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
	{ radius, wider }: ChillNumbers | FlashNumbers | GatherNumbers | HoofNumbers,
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

/**
 * Lets out the light of an ally: it hurts a little every foe that fights within its reach, and the one it was
 * sent at, and leaves them unable to see for a while. Answers whether it hurt anybody.
 */
export function flash(game: Game, ally: Ally, light: FlashNumbers): boolean {
	let radius = spreadOf(ally, light);
	let landed = false;
	let { target } = ally;
	let dazzled = new Set(foesAround(game, ally, radius));
	if (target !== null && Math.hypot(target.x - ally.x, target.y - ally.y) <= radius)
		dazzled.add(target);
	for (let foe of dazzled) {
		landed = hitFoe(game, ally, foe, { direction: directionTo(ally, foe) }) || landed;
		let mind = mindOf(foe);
		mind.lost = Math.max(mind.lost, light.blinds);
	}
	game.emit("ally-flash", ally, { ally: ally.kind, radius });
	return landed;
}

/**
 * Brings the foes that lie in wait near an ally into sight. They stay as they were, so one that has noticed
 * nobody can still be surprised; one that dived to attack comes out by itself.
 */
function find(game: Game, ally: Ally, far: number): void {
	for (let foe of game.room.foes) {
		let isWaiting = foe.action.kind === "idle" || foe.action.kind === "hunt";
		if (!isUnseen(foe) || !isWaiting || Math.hypot(foe.x - ally.x, foe.y - ally.y) > far) continue;
		mindOf(foe).hidden = false;
		game.emit("emerged", foe);
	}
}

/** What something an ally gives counts for: more once its spell improves it. */
function given(ally: Ally, { from, to }: TendNumbers["mana"], effect: "mana" | "stamina"): number {
	return hasEffect(ally, effect) ? to : from;
}

/** Gives the character breath and mana while they stand near an ally that looks after them. */
function tend(
	game: Game,
	ally: Ally,
	{ mana, radius, stamina }: TendNumbers,
	seconds: number,
): void {
	let { hero } = game;
	if (Math.hypot(hero.x - ally.x, hero.y - ally.y) > radius) return;
	breathe(game, given(ally, stamina, "stamina") * seconds);
	game.magic.restore(given(ally, mana, "mana") * seconds);
}

/** Gives life back to the others of the branch in the aura of an ally, while the character fights with them. */
function mend(game: Game, ally: Ally, { mends }: AuraNumbers, seconds: number): void {
	if (game.leftAlone >= ALONE.grace) return;
	for (let other of game.allies) {
		if (other.mate === null && auraOn(game, other).includes(ally))
			other.life = Math.min(1, other.life + mends * seconds);
	}
}

/** Slows the foes that fight around an ally, for as long after they step away as it says. */
function chill(game: Game, ally: Ally, radius: number, lasts: number): void {
	for (let foe of foesAround(game, ally, radius)) slow(foe, lasts);
}

/**
 * Writes a rune under the foe an ally strikes, once the one before is some seconds old. It slows whoever stands
 * on it while it shines, and bursts as it goes out when its spell has learned to.
 */
function inscribe(
	game: Game,
	ally: Ally,
	{ every, lasts, radius, share, slows }: RuneNumbers,
	seconds: number,
): void {
	let [rune] = ally.embers;
	if (rune === undefined) {
		let { action, target } = ally;
		if (action.kind !== "strike" || target === null) return;
		ally.embers = [{ x: target.x, y: target.y, time: 0 }];
		return;
	}
	let wasLit = rune.time < lasts;
	rune.time += seconds;
	if (rune.time >= every) ally.embers = [];
	if (!wasLit) return;
	if (rune.time < lasts) {
		for (let foe of foesAround(game, rune, radius)) slow(foe, slows);
		return;
	}
	if (!hasEffect(ally, "explode")) return;
	game.emit("ally-slam", rune, { ally: ally.kind, radius });
	burstAround(game, ally, { x: rune.x, y: rune.y, radius, share });
}

/** Runs for a step what an ally that has risen does by being there. */
export function stepPresence(game: Game, ally: Ally, seconds: number): void {
	if (ally.action.kind === "rise") return;
	let { aura, chill: cold, finds, gathers, rune, tends, trail } = ally.form;
	if (trail !== undefined) smoulder(game, ally, trail, seconds);
	if (rune !== undefined) inscribe(game, ally, rune, seconds);
	if (tends !== undefined) tend(game, ally, tends, seconds);
	if (gathers !== undefined && ally.action.kind === "windup") gather(game, ally, gathers, seconds);
	if (cold !== undefined) chill(game, ally, spreadOf(ally, cold), cold.slows);
	if (finds !== undefined) find(game, ally, finds);
	stepStandard(game, ally, seconds);
	if (aura === undefined) return;
	mend(game, ally, aura, seconds);
	if (hasEffect(ally, "slow")) chill(game, ally, aura.slows, ALLY_EFFECTS.aura.slow);
}
