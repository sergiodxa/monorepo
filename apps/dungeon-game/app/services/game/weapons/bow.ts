/**
 * The bow in the character's hands: where it points while it is drawn, the arrow it lets go, and that
 * arrow's flight through one foe or several.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Pointing, Target } from "../magic/aim";
import type { Arrow, Controls, Foe, Hand, Property, Vector } from "../types";

import { directionTo, FACINGS, facingOf } from "../combat";
import { WEAPON_DAMAGE } from "../damage";
import { dummyAt, isInSight, isWall, sizeOf, TILE } from "../floor";
import { isBeaten, isHiding } from "../foes/state";
import { hitBack } from "../foes/throws";
import { reflects, throwBack } from "../foes/traits";
import { aimAt } from "../magic/aim";
import { powerOfPiece } from "../named/named";
import { touchAt, touchDetail } from "../styles/detail";

import type { drawn, Draw } from "./moves";

import { amountOf, effectsOfHit } from "./effects";
import { heldIn, powerWith } from "./hands";

/** How close an arrow has to pass to hit a foe, how high it flies, and how far the assist sees. */
export const SHOT = { touch: 11, height: 4, assist: 190 } as const;

/**
 * What the properties of a bow do to its arrows: the radians between the ones that leave together and
 * the share of the power the added ones have, how far one bounces to another foe, and how far and how
 * wide it looks for one to chase.
 */
const SPECIAL = {
	multiply: { spread: 0.16, power: 0.6 },
	bounce: 90,
	chase: { range: 120, arc: Math.PI / 3 },
} as const;

/** The properties of the bow a hand shoots with. */
function propertiesOf({ progress }: Game, hand: Hand): ReadonlyArray<Property> {
	return heldIn(progress.gear, hand)?.item?.properties ?? [];
}

/** A direction turned by some radians. */
function turned({ x, y }: Vector, by: number): Vector {
	return { x: x * Math.cos(by) - y * Math.sin(by), y: x * Math.sin(by) + y * Math.cos(by) };
}

/** The closest foe an arrow can go for next: in plain sight, in range, and not hit by it yet. */
function nextFoe({ room }: Game, arrow: Arrow, range: number, arc = Math.PI): Foe | null {
	let front = directionTo({ x: 0, y: 0 }, arrow.velocity);
	let closest: Foe | null = null;
	let least = range;
	for (let foe of room.foes) {
		if (arrow.shot?.struck.has(foe.id) || isBeaten(foe) || isHiding(foe)) continue;
		let distance = Math.hypot(foe.x - arrow.x, foe.y - SHOT.height - arrow.y);
		let way = wayTo(arrow, foe);
		if (distance > least || way.x * front.x + way.y * front.y < Math.cos(arc)) continue;
		if (isInSight(room, arrow, foe)) [closest, least] = [foe, distance];
	}
	return closest;
}

/** The way from an arrow to the body of a foe, at the height it flies. */
function wayTo(arrow: Arrow, foe: Foe): Vector {
	return directionTo(arrow, { x: foe.x, y: foe.y - SHOT.height });
}

/** Bends an arrow toward the foe it chases, by at most some radians. */
function chase(game: Game, arrow: Arrow, most: number): void {
	let foe = nextFoe(game, arrow, SPECIAL.chase.range, SPECIAL.chase.arc);
	if (foe === null) return;
	let { x, y } = arrow.velocity;
	let way = wayTo(arrow, foe);
	let away = Math.atan2(x * way.y - y * way.x, x * way.x + y * way.y);
	arrow.velocity = turned(arrow.velocity, Math.max(-most, Math.min(most, away)));
}

/** Sends an arrow that has just hit toward another foe, answering whether there was one. */
function bounce(game: Game, arrow: Arrow): boolean {
	let foe = nextFoe(game, arrow, SPECIAL.bounce);
	if (foe === null || arrow.shot === undefined) return false;
	let speed = Math.hypot(arrow.velocity.x, arrow.velocity.y);
	let way = wayTo(arrow, foe);
	arrow.velocity = { x: way.x * speed, y: way.y * speed };
	arrow.shot.range = Math.max(arrow.shot.range, SPECIAL.bounce);
	return true;
}

/**
 * Points the bow while it is drawn, as a spell in hand: ahead for a tap, and from then on with the right
 * stick, a finger, or whatever moves the character. With no time to read them, the aim stays as it was.
 */
export function aimBow(game: Game, { cancel, move }: Controls, seconds: number): void {
	let { aim, hero } = game;
	if (seconds > 0) aim.bow.step({ cancel, move, stick: aim.stick }, seconds);
	if (cancel === true) aim.spend();
	let isMoving = move.x !== 0 || move.y !== 0;
	let front = isMoving && !aim.bow.isStill ? move : FACINGS[hero.facing];
	let pointing = aim.bow.pointing(front);
	let { direction } = targetOf(game, pointing);
	hero.aim = direction;
	if (pointing.by !== "front") hero.facing = facingOf(direction);
	else if (isMoving) hero.facing = facingOf(front);
}

/** Where an arrow would go from here, and the foe it is for. */
function targetOf({ hero, room }: Game, pointing: Pointing): Target {
	return aimAt({ foes: room.foes, from: hero, room }, { ...pointing, range: SHOT.assist });
}

/** Where the arrow on the string would go, while the player aims it; null at any other time. */
export function aimedShot(game: Game): Target | null {
	let { aim, hero } = game;
	let { action } = hero;
	let isDrawn = action.kind === "charge" && action.weapon === "bow";
	if (!isDrawn || !aim.bow.isAiming) return null;
	return targetOf(game, aim.bow.pointing(FACINGS[hero.facing]));
}

/** The share of the power of a shot each of its arrows has: the first, the ones of its property, and the rest. */
function shareOf(
	index: number,
	own: number,
	{ power, share }: { power: number; share: number },
): number {
	if (index === 0) return 1;
	return index <= own ? power : share;
}

/** Lets an arrow go toward where the bow points, with weaker ones beside it from a bow that multiplies. */
export function loose(game: Game, hand: Hand, draw: Draw, arrow: ReturnType<typeof drawn>): void {
	let { hero } = game;
	let aim = hero.aim ?? FACINGS[hero.facing];
	hero.aim = null;
	game.aim.spend();
	let properties = propertiesOf(game, hand);
	let { power, spread } = SPECIAL.multiply;
	let { arrows, pierces = false } = powerOfPiece(heldIn(game.progress.gear, hand)?.item);
	let own = amountOf(properties, "multiply");
	hero.shots = (hero.shots ?? 0) + 1;
	let more = arrows !== undefined && hero.shots % arrows.every === 0 ? arrows.arrows : 0;
	for (let index = 0; index <= own + more; index++) {
		let side = Math.ceil(index / 2) * (index % 2 === 0 ? 1 : -1);
		let way = index === 0 ? aim : turned(aim, side * spread);
		game.arrows.push({
			x: hero.x + way.x * 6,
			y: hero.y - SHOT.height + way.y * 6,
			velocity: { x: way.x * arrow.speed, y: way.y * arrow.speed },
			power: arrow.power * shareOf(index, own, { power, share: arrows?.share ?? 0 }),
			returned: false,
			shot: {
				hand,
				range: draw.range,
				through: pierces ? Infinity : draw.through,
				struck: new Set(),
				held: hero.held,
				isFull: arrow.share >= 1,
				effects: effectsOfHit(draw.effects, properties),
			},
		});
	}
}

/**
 * Moves one of the character's arrows for a step and lands it on the foes it meets. Its power grows
 * with the combo at the moment it lands. The foes past those it goes through are the ones it bounces to.
 * @returns whether it is still in the air.
 */
export function flyShot(game: Game, arrow: Arrow, seconds: number): boolean {
	let { shot } = arrow;
	if (shot === undefined) return false;
	let properties = propertiesOf(game, shot.hand);
	let turn = amountOf(properties, "chase") * seconds;
	if (turn > 0) chase(game, arrow, turn);
	arrow.x += arrow.velocity.x * seconds;
	arrow.y += arrow.velocity.y * seconds;
	shot.range -= Math.hypot(arrow.velocity.x, arrow.velocity.y) * seconds;
	let { columns, rows } = sizeOf(game.room);
	let isOutside = arrow.x < 0 || arrow.y < 0 || arrow.x > columns * TILE || arrow.y > rows * TILE;
	let dummy = dummyAt(game.room, arrow.x, arrow.y);
	if (dummy !== undefined) {
		game.strikeFoe(dummy, { power: arrow.power, direction: arrow.velocity });
		return false;
	}
	if (shot.range <= 0 || isOutside || isWall(game.room, arrow.x, arrow.y)) return false;
	let direction = directionTo({ x: 0, y: 0 }, arrow.velocity);
	let shadow = { x: arrow.x, y: arrow.y + SHOT.height };
	let touch = touchAt(shadow, SHOT.touch, WEAPON_DAMAGE.bow);
	touchDetail(game, touch);
	if (hitBack(game, touch.covers, direction)) return false;
	for (let foe of game.room.foes) {
		if (shot.struck.has(foe.id)) continue;
		if (Math.hypot(foe.x - arrow.x, foe.y - SHOT.height - arrow.y) >= SHOT.touch) continue;
		if (reflects(foe, direction)) {
			throwBack(game, foe, arrow);
			return true;
		}
		shot.struck.add(foe.id);
		let { effects, hand, held = 0, isFull = false } = shot;
		game.strikeFoe(foe, {
			power: powerWith(game, hand, arrow.power),
			direction,
			hand,
			effects,
			held,
			isFull,
		});
		if (shot.struck.size <= shot.through) continue;
		let bounces = shot.struck.size - shot.through;
		return bounces <= amountOf(properties, "bounce") && bounce(game, arrow);
	}
	return true;
}
