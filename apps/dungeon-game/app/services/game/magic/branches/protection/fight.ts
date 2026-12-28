/**
 * What protection changes in a fight: the hits a barrier stops, the foes and the shots a wall holds on its side,
 * and the blows that fall on somebody made of stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../../combat";
import type { Game } from "../../../engine";
import type { StrikeMark } from "../../../growth/types";
import type { Arrow, Foe, Vector } from "../../../types";
import type { SpellZone } from "../../field";
import type { SpellId } from "../../spells";

import { quarryOf } from "../../../allies/state";
import { directionTo, FACINGS, facingOf } from "../../../combat";
import { mindOf } from "../../../foes/mind";
import { isBeaten, isUnseen, speedOf } from "../../../foes/state";
import { isStone } from "../../../foes/stone";
import { isGreat } from "../../../foes/stray";
import { isSteady } from "../../../foes/traits";
import { isBlocked, move, wayTo } from "../../../movement";
import { hurt } from "../../../strikes";
import { push } from "../../../weapons/effects";
import { SPELL_EARNS } from "../../balance";
import { boonOf } from "../../boons";
import { SPELLBOOK } from "../../spells";

import { BARRIER, GAZE, RETURNS, SHIELDS } from "./balance";
import { gapTo, isCrossed, placeBy } from "./line";

/** How near the middle of the character a shot has to come to meet their barrier, in pixels. */
const MEETS = 14;

/** A shot sent back by a spell: the one that did, and the power it lands with. */
export interface SentBack {
	spell: SpellId;
	power: number;
}

/** The shields that stand in the room, or none. */
function wallsOf({ magic }: Game): SpellZone[] {
	return magic.field.zones.filter(({ kind }) => kind === "shields");
}

/** Whether a barrier is up between the character and what comes from a direction. */
function isFacedBy({ hero }: Game, { x, y }: Vector): boolean {
	let front = FACINGS[hero.facing];
	return -(front.x * x + front.y * y) > BARRIER.front;
}

/** Trains the spell of a wall with a foe, the first time it stops something of it. */
function learnFrom(game: Game, { cast }: SpellZone, foe: Foe | undefined): void {
	if (foe === undefined || cast.reached.has(foe.id)) return;
	if (cast.reached.size === 0) game.magic.practise(cast.spell);
	cast.reached.add(foe.id);
	game.train("magic", SPELL_EARNS.advanced, foe);
}

/** Shoves a foe that struck a barrier from close, and gives it part of its blow once the spell has learned to. */
function answer(game: Game, foe: Foe, { direction }: Hit): void {
	let barrier = boonOf(game.hero, "barrier");
	if (barrier === null || isBeaten(foe)) return;
	let back = { x: -direction.x, y: -direction.y };
	if (!isGreat(foe) && !isSteady(foe)) push(foe, back, BARRIER.shove);
	if (!barrier.effects.has("reflect")) return;
	let { bite, answers } = BARRIER;
	let { damage } = SPELLBOOK.barrier;
	let blow = { power: barrier.power * answers, damage, direction: back };
	hurt(game, foe, blow, 0, { bite, harm: "spell", spell: "barrier" });
}

/**
 * Puts the barrier of the character in the way of a hit that comes from ahead, and answers whether it stopped
 * it. A strong hit spends all of it.
 */
export function isBarred(game: Game, hit: Hit): boolean {
	let { hero, room } = game;
	let barrier = boonOf(hero, "barrier");
	if (barrier === null || barrier.uses <= 0 || !isFacedBy(game, hit.direction)) return false;
	barrier.uses = hit.strong === true ? 0 : barrier.uses - 1;
	game.emit("barriered", hero);
	let id = hit.by?.by === "foe" ? hit.by.id : null;
	let foe = room.foes.find((one) => one.id === id);
	if (foe === undefined) return true;
	if (!barrier.met.has(foe.id)) {
		if (barrier.met.size === 0) game.magic.practise("barrier");
		barrier.met.add(foe.id);
		game.train("magic", SPELL_EARNS.basic, foe);
	}
	if (Math.hypot(foe.x - hero.x, foe.y - hero.y) <= BARRIER.near) answer(game, foe, hit);
	return true;
}

/** Whether shields stand between a foe that strikes from close and whoever it strikes. */
export function isWalled(game: Game, foe: Foe | null | undefined, at: Vector): boolean {
	if (foe === null || foe === undefined) return false;
	if (Math.hypot(foe.x - at.x, foe.y - at.y) > SHIELDS.near) return false;
	let wall = wallsOf(game).find((one) => isCrossed(one, foe, at));
	if (wall === undefined) return false;
	learnFrom(game, wall, foe);
	game.emit("barriered", foe);
	return true;
}

/** Whether something of protection stops a hit on the character: their barrier, or shields in between. */
export function isShielded(game: Game, hit: Hit): boolean {
	let { by } = hit;
	let foe = by?.by === "foe" ? game.room.foes.find(({ id }) => id === by.id) : undefined;
	return isWalled(game, foe, game.hero) || isBarred(game, hit);
}

/** Turns a shot around, to land on the foes with the power of a spell. */
function sendBack(arrow: Arrow, sent: SentBack): void {
	let { x, y } = arrow.velocity;
	arrow.velocity = { x: -x * RETURNS.speed, y: -y * RETURNS.speed };
	arrow.returned = true;
	arrow.sent = sent;
}

/** The foe a shot left, while it stands. */
function shooterOf({ room }: Game, { by }: Arrow): Foe | undefined {
	return by?.by === "foe" ? room.foes.find(({ id }) => id === by.id) : undefined;
}

/**
 * Has a shot of a foe meet what protection put in its way, after a step from a point. The barrier of the
 * character sends it back, and so does a wall that has learned to; any other wall ends it.
 * @returns whether the shot is still in the air.
 */
export function meetShields(game: Game, arrow: Arrow, from: Vector): boolean {
	if (arrow.returned) return true;
	let { hero } = game;
	/** A shot flies above the floor, where the line of the wall is. */
	let [one, other] = [from, arrow].map(({ x, y }) => ({ x, y: y + 4 })) as [Vector, Vector];
	let wall = wallsOf(game).find((zone) => isCrossed(zone, one, other));
	if (wall !== undefined) {
		learnFrom(game, wall, shooterOf(game, arrow));
		game.emit("barriered", { x: arrow.x, y: arrow.y });
		if (!wall.cast.effects.has("reflect")) return false;
		sendBack(arrow, { spell: wall.cast.spell, power: wall.power * RETURNS.power });
		return true;
	}
	let barrier = boonOf(hero, "barrier");
	if (barrier === null || barrier.uses <= 0) return true;
	if (Math.hypot(hero.x - arrow.x, hero.y - 4 - arrow.y) > MEETS) return true;
	let direction = directionTo({ x: 0, y: 0 }, arrow.velocity);
	let { by, power, strong = false } = arrow;
	if (!isBarred(game, { power, direction, strong, ...(by === undefined ? {} : { by }) }))
		return true;
	sendBack(arrow, { spell: "barrier", power: barrier.power * RETURNS.power });
	return true;
}

/** Lands a shot that a spell sent back on a foe. */
export function landSent(
	game: Game,
	foe: Foe,
	{ power, spell }: SentBack,
	direction: Vector,
): void {
	let { damage, numbers } = SPELLBOOK[spell];
	let hit = { power, damage, direction };
	hurt(game, foe, hit, 0, { bite: numbers.bite * RETURNS.bite, harm: "spell", spell });
}

/**
 * Walks a foe around the end of a wall that is nearer to it, or the other when that one meets the room: out past
 * the last shield first, by a way free of pillars, and then to the other side.
 */
function goAround(game: Game, foe: Foe, wall: SpellZone, seconds: number): void {
	let { half, x, y } = wall;
	let long = Math.hypot(half.x, half.y);
	let { across, along } = placeBy(wall, foe);
	let side = across < 0 ? -1 : 1;
	let near = along < 0 ? -1 : 1;
	let off = { x: (half.y / long) * side, y: (-half.x / long) * side };
	let isOut = Math.abs(along) > long + SHIELDS.thick;
	let end = [near, -near]
		.map((way) => {
			let out = (way * (long + SHIELDS.thick * 2)) / long;
			let back = SHIELDS.thick * (isOut ? -2 : 1.5);
			return { x: x + half.x * out + off.x * back, y: y + half.y * out + off.y * back };
		})
		.find((spot) => !isBlocked(game, spot));
	if (end === undefined) return;
	let way = isOut ? directionTo(foe, end) : wayTo(game.room, foe, end);
	let far = speedOf(foe) * seconds;
	move(game.room, foe, { x: way.x * far, y: way.y * far }, { foe: true });
	foe.facing = facingOf(way);
}

/** Whether the shields right in front of a foe are between it and whoever it is after. */
function isInTheWay(wall: SpellZone, foe: Vector, quarry: Vector): boolean {
	let long = Math.hypot(wall.half.x, wall.half.y);
	let wide = (long + SHIELDS.thick) / long;
	let line = { ...wall, half: { x: wall.half.x * wide, y: wall.half.y * wide } };
	let isNear = Math.abs(placeBy(wall, foe).across) < SHIELDS.thick * 2;
	return isNear && isCrossed(line, foe, quarry);
}

/** Whether a step took somebody closer to the shields than they let anybody come. */
function isHeldBy(wall: SpellZone, from: Vector, foe: Vector): boolean {
	let [before, now] = [placeBy(wall, from), placeBy(wall, foe)];
	let side = before.across < 0 ? -1 : 1;
	let isPast = Math.abs(now.along) > Math.hypot(wall.half.x, wall.half.y) + SHIELDS.thick;
	let isNearer = now.across * side < before.across * side;
	return !isPast && isNearer && now.across * side < SHIELDS.thick;
}

/** Has a great foe that is right by the shields wear them down. */
function strain(game: Game, foe: Foe, seconds: number): void {
	for (let wall of wallsOf(game)) {
		if (gapTo(wall, foe) < SHIELDS.thick * 3) wall.time += seconds * (SHIELDS.strains - 1);
	}
}

/**
 * Keeps a foe on its side of the shields after a step from a point. One that comes for somebody goes around
 * them, one that runs into them stops, and the wall lasts less with a great one right by it.
 */
export function holdBack(game: Game, foe: Foe, from: Vector, seconds: number): void {
	if (isGreat(foe)) strain(game, foe, seconds);
	if (isUnseen(foe) || (foe.x === from.x && foe.y === from.y)) return;
	for (let wall of wallsOf(game)) {
		let isHeld = isHeldBy(wall, from, foe);
		let isHunting = foe.action.kind === "hunt";
		if (!isHeld && !(isHunting && isInTheWay(wall, from, quarryOf(game, foe)))) continue;
		[foe.x, foe.y] = [from.x, from.y];
		learnFrom(game, wall, foe);
		if (foe.action.kind === "charge") foe.action = { kind: "rest", time: 0, length: 1 };
		if (isHunting) goAround(game, foe, wall, seconds);
		return;
	}
}

/** What a blow on a foe is multiplied by: more for a heavy one that lands on stone. */
export function chiselOn(foe: Foe, marks: ReadonlyArray<StrikeMark>): number {
	return isStone(foe) && isHeavy(marks) ? GAZE.heavy : 1;
}

/** Whether a blow is heavy enough for stone: a slow one, or one held until it was full. */
function isHeavy(marks: ReadonlyArray<StrikeMark>): boolean {
	return marks.includes("heavy") || marks.includes("charged");
}

/** Has pieces fly from a foe of stone that a heavy blow reached, once for each gaze that has learned to. */
export function shatter(game: Game, foe: Foe, marks: ReadonlyArray<StrikeMark>): void {
	let { stone } = mindOf(foe);
	if (stone === null || stone.shards <= 0 || !isHeavy(marks)) return;
	let { bite, radius, share } = GAZE.shards;
	let power = stone.shards * share;
	stone.shards = 0;
	game.emit("splintered", foe);
	let { damage } = SPELLBOOK["medusa-gaze"];
	for (let other of game.room.foes.slice()) {
		if (other === foe || isUnseen(other) || isBeaten(other)) continue;
		if (Math.hypot(other.x - foe.x, other.y - foe.y) > radius) continue;
		let hit = { power, damage, direction: directionTo(foe, other) };
		hurt(game, other, hit, 0, { bite, harm: "spell", spell: "medusa-gaze" });
	}
}
