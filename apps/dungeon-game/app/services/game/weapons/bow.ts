/**
 * What the character shoots: where a bow, a sling or a chakram points while it is drawn, what it lets
 * go, and the flight of an arrow or a stone through one foe or several.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Pointing, Target } from "../magic/aim";
import type { Arrow, Controls, Foe, Hand, HeroAction, Property, Vector } from "../types";

import { directionTo, FACINGS, facingOf } from "../combat";
import { WEAPON_DAMAGE } from "../damage";
import { dummyAt, isInSight, isWall, sizeOf, TILE } from "../floor";
import { graceOf, isBeaten, isHiding } from "../foes/state";
import { hitBack } from "../foes/throws";
import { reflects, throwBack } from "../foes/traits";
import { aimAt } from "../magic/aim";
import { powerOfPiece } from "../named/named";
import { touchAt, touchDetail } from "../styles/detail";
import { bendAround } from "../styles/elementals/draft";

import type { drawn, Draw, Shooting } from "./moves";

import { isFinisher, stepFor } from "./chain";
import { flyDisc, launched } from "./disc";
import { amountOf, effectsOfHit, joinEffects } from "./effects";
import { heldIn, powerWith } from "./hands";
import { isShooting } from "./moves";

/** How close a shot has to pass to hit a foe, and how high it flies. */
export const SHOT = { touch: 11, height: 4 } as const;

/** How far the assist of each weapon sees: a little past its range. */
const ASSIST: Readonly<Record<Shooting, number>> = { bow: 190, sling: 148, chakram: 150 };

/**
 * What the properties of a weapon do to its shots: the radians between the ones that leave together and
 * the share of the power the added ones have, how far one bounces to another foe, and how far and how
 * wide it looks for one to chase.
 */
const SPECIAL = {
	multiply: { spread: 0.16, power: 0.6 },
	bounce: 90,
	chase: { range: 120, arc: Math.PI / 3 },
} as const;

/** The properties of the weapon a hand shoots with. */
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
 * Points what is being drawn, as a spell in hand: ahead for a tap, and from then on with the right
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

/** Where a shot would go from here, and the foe it is for. */
function targetOf({ hero, room }: Game, pointing: Pointing): Target {
	let { action } = hero;
	let weapon = action.kind === "charge" && isShooting(action.weapon) ? action.weapon : "bow";
	return aimAt({ foes: room.foes, from: hero, room }, { ...pointing, range: ASSIST[weapon] });
}

/** Where the shot in hand would go, while the player aims it; null at any other time. */
export function aimedShot(game: Game): Target | null {
	let { aim, hero } = game;
	let { action } = hero;
	let isDrawn = action.kind === "charge" && isShooting(action.weapon);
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

/** How much further and wider a throw goes for the time it was held, with a piece that gains by it. */
function windOf({ progress }: Game, hand: Hand, held: number): { range: number; wide: number } {
	let { winds } = powerOfPiece(heldIn(progress.gear, hand)?.item);
	if (winds === undefined) return { range: 1, wide: 1 };
	let share = Math.min(1, Math.max(0, held) / winds.seconds);
	return { range: 1 + winds.range * share, wide: 1 + winds.wide * share };
}

/** Lets a shot go toward where the character points, with weaker ones beside it from a weapon that multiplies. */
export function loose(
	game: Game,
	{ hand, time, weapon }: HeroAction & { kind: "charge" },
	draw: Draw,
	arrow: ReturnType<typeof drawn>,
): void {
	if (!isShooting(weapon)) return;
	let { hero } = game;
	let isFull = arrow.share >= 1;
	let does = joinEffects(draw.effects, isFull ? draw.charged : {});
	let { kept = hand } = heldIn(game.progress.gear, hand) ?? {};
	let aim = hero.aim ?? FACINGS[hero.facing];
	hero.aim = null;
	game.aim.spend();
	let properties = propertiesOf(game, hand);
	let { power, spread } = SPECIAL.multiply;
	let { arrows, pierces = false } = powerOfPiece(heldIn(game.progress.gear, hand)?.item);
	let wound = windOf(game, hand, time - draw.time.least);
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
				weapon,
				isLast: isFinisher(weapon, stepFor({ ...hero.chain, time: 1 }, kept, weapon)),
				range: (isFull ? (draw.far?.range ?? draw.range) : draw.range) * wound.range,
				through: pierces ? Infinity : draw.through,
				struck: new Set(),
				held: hero.held,
				isFull,
				effects: effectsOfHit(does, properties),
				...(draw.far === undefined
					? {}
					: { disc: { ...launched(game, hand, isFull ? draw.far.stays : 0), wide: wound.wide } }),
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
	if (shot.disc !== undefined) return flyDisc(game, arrow, seconds);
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
	bendAround(game, arrow);
	let direction = directionTo({ x: 0, y: 0 }, arrow.velocity);
	let shadow = { x: arrow.x, y: arrow.y + SHOT.height };
	let touch = touchAt(shadow, SHOT.touch, WEAPON_DAMAGE[shot.weapon]);
	touchDetail(game, touch);
	if (hitBack(game, touch.covers, direction)) return false;
	for (let foe of game.room.foes) {
		if (shot.struck.has(foe.id)) continue;
		if (Math.hypot(foe.x - arrow.x, foe.y - SHOT.height - arrow.y) >= SHOT.touch + graceOf(foe))
			continue;
		if (reflects(foe, direction)) {
			throwBack(game, foe, arrow);
			return true;
		}
		shot.struck.add(foe.id);
		let { effects, hand, held = 0, isFull = false, isLast } = shot;
		game.strikeFoe(foe, {
			power: powerWith(game, hand, arrow.power),
			direction,
			hand,
			effects,
			held,
			isFull,
			isLast,
		});
		if (shot.struck.size <= shot.through) continue;
		let bounces = shot.struck.size - shot.through;
		return bounces <= amountOf(properties, "bounce") && bounce(game, arrow);
	}
	return true;
}
