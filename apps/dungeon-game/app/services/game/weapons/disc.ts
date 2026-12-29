/**
 * The flight of the chakram: out in a line through everyone in its way, a turn at the end of it or at a
 * wall, and the way back to the hand, which nothing stops. Whether the hand is empty is read from the
 * discs in the air, so one that is no longer there is always back with whoever threw it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Arrow, Disc, Foe, Hand, Vector } from "../types";

import { LINK } from "../balance";
import { directionTo } from "../combat";
import { WEAPON_DAMAGE } from "../damage";
import { dummyAt, isInSight, isWall, sizeOf, TILE } from "../floor";
import { graceOf, isBeaten, isHiding, swayOf } from "../foes/state";
import { hitBack } from "../foes/throws";
import { reflects } from "../foes/traits";
import { move } from "../movement";
import { powerOfPiece } from "../named/named";
import { touchAt, touchDetail } from "../styles/detail";

import { heldIn, powerWith } from "./hands";

/**
 * The numbers of the flight: how close it passes to cut and to be caught, the share of its power on each
 * part of the way after the first, the seconds between two cuts while it stays, how much faster it comes
 * back each second, and the longest it can take.
 */
export const DISC = {
	touch: 12,
	catch: 9,
	height: 6,
	home: 0.75,
	stay: { share: 0.35, every: 0.16 },
	quickens: 420,
	most: 4,
} as const;

/** Whether a hand's chakram is in the air, which leaves that hand with nothing to throw. */
export function isAway({ arrows }: Pick<Game, "arrows">, hand: Hand): boolean {
	return arrows.some(({ shot }) => shot?.disc !== undefined && shot.hand === hand);
}

/** A disc that has just left the hand, with the seconds it stays at the end of its way. */
export function launched(game: Game, hand: Hand, stays: number): Disc {
	let item = heldIn(game.progress.gear, hand)?.item ?? null;
	let { flight } = powerOfPiece(item);
	return {
		item: item?.id ?? "",
		part: "out",
		time: 0,
		stays: Math.max(stays, flight?.gathers?.stays ?? 0),
		met: new Set(),
	};
}

/** Begins another part of the flight, on which everyone can be cut again. */
function enter({ shot }: Arrow, disc: Disc, part: Disc["part"]): void {
	disc.part = part;
	disc.time = 0;
	if (part === "staying") disc.met = new Set(shot!.struck);
	shot!.struck = new Set();
}

/** What a disc cuts with on the part of the way it is on. */
function shareOf({ part }: Disc): number {
	if (part === "out") return 1;
	return part === "staying" ? DISC.stay.share : DISC.home;
}

/**
 * Cuts everyone the disc touches, once on each part of its way; only on the way out it pushes them, so it
 * never drags anyone to whoever threw it. Answers whether something turned it back.
 */
function cut(game: Game, arrow: Arrow, disc: Disc, way: Vector): boolean {
	let shot = arrow.shot!;
	let isOut = disc.part === "out";
	let { wide = 1 } = disc;
	let touch = touchAt(
		{ x: arrow.x, y: arrow.y + DISC.height },
		DISC.touch * wide,
		WEAPON_DAMAGE[shot.weapon],
	);
	touchDetail(game, touch);
	hitBack(game, touch.covers, way);
	let dummy = dummyAt(game.room, arrow.x, arrow.y);
	for (let foe of game.room.foes.slice()) {
		if (shot.struck.has(foe.id)) continue;
		let isNear =
			Math.hypot(foe.x - arrow.x, foe.y - DISC.height - arrow.y) < DISC.touch * wide + graceOf(foe);
		if (!isNear && foe !== dummy) continue;
		shot.struck.add(foe.id);
		if (reflects(foe, way)) {
			game.emit("blocked", foe);
			game.alert(foe);
			if (isOut) return true;
			continue;
		}
		game.strikeFoe(foe, {
			power: powerWith(game, shot.hand, arrow.power * shareOf(disc)),
			direction: way,
			hand: shot.hand,
			effects: disc.part === "staying" ? {} : shot.effects,
			held: isOut ? (shot.held ?? 0) : 0,
			isFull: isOut && shot.isFull === true,
			isLast: isOut && shot.isLast,
			...(isOut ? {} : { push: { x: 0, y: 0 } }),
		});
	}
	return isOut && dummy !== undefined;
}

/** The closest foe the disc has yet to cut, in plain sight of it, for a piece that looks for one more. */
function nextFoe({ room }: Game, { x, y }: Vector, met: Set<number>, range: number): Foe | null {
	let closest: Foe | null = null;
	let least = range;
	for (let foe of room.foes) {
		if (met.has(foe.id) || isBeaten(foe) || isHiding(foe) || foe.isDummy === true) continue;
		let far = Math.hypot(foe.x - x, foe.y - DISC.height - y);
		if (far <= least && isInSight(room, { x, y }, foe)) [closest, least] = [foe, far];
	}
	return closest;
}

/** Sends the disc straight at a point. */
function head(arrow: Arrow, to: Vector, speed: number): void {
	let way = directionTo(arrow, to);
	arrow.velocity = { x: way.x * speed, y: way.y * speed };
}

/** What comes after a part of the way: staying for a moment, one more foe, or the hand. */
function turnBack(game: Game, arrow: Arrow, disc: Disc): void {
	if (disc.part === "out" && disc.stays > 0) return enter(arrow, disc, "staying");
	let { seeks } = flightOf(game, arrow);
	let met = disc.part === "out" ? new Set(arrow.shot!.struck) : disc.met;
	let next = seeks === undefined ? null : nextFoe(game, arrow, met, seeks);
	enter(arrow, disc, next === null ? "home" : "seeking");
	disc.seeks = next?.id;
}

/** What the piece that was thrown changes of its flight. */
function flightOf({ progress }: Game, { shot }: Arrow) {
	return powerOfPiece(heldIn(progress.gear, shot!.hand)?.item).flight ?? {};
}

/** Draws the foes around the disc in while it stays, each as much as it gives in to the wind. */
function gather({ room }: Game, { x, y }: Vector, { pulls, radius }: Gathering, seconds: number) {
	let eye = { x, y: y + DISC.height };
	for (let foe of room.foes) {
		let far = Math.hypot(foe.x - eye.x, foe.y - eye.y);
		if (far > radius || far < 3 || isBeaten(foe) || foe.isDummy === true) continue;
		let way = directionTo(foe, eye);
		let step = Math.min(far, pulls * swayOf(foe) * seconds);
		move(room, foe, { x: way.x * step, y: way.y * step }, { foe: true });
	}
}

/** How far around the disc a piece pulls, and how fast. */
interface Gathering {
	radius: number;
	pulls: number;
}

/** Puts the disc back in the hand, whose weapon flashes when that throw was the last of its chain. */
function land(game: Game, { shot }: Arrow): void {
	let { hero } = game;
	let { hand, isLast } = shot!;
	hero.caught = hand;
	game.emit("caught", hero);
	if (!isLast || hero.rushed === true) return;
	hero.link = { hand, time: LINK.window };
	game.emit("flash", hero);
}

/** Turns the disc around whoever threw it, answering whether the round is over. */
function circle({ hero }: Game, arrow: Arrow, disc: Disc, { lasts, radius }: Round): boolean {
	let turn = disc.from! + (disc.time / lasts) * Math.PI * 2;
	let to = {
		x: hero.x + Math.cos(turn) * radius,
		y: hero.y - DISC.height + Math.sin(turn) * radius,
	};
	arrow.velocity = { x: -Math.sin(turn) * radius, y: Math.cos(turn) * radius };
	Object.assign(arrow, to);
	return disc.time >= lasts;
}

/** The seconds and the distance of a round about whoever threw the disc. */
interface Round {
	lasts: number;
	radius: number;
}

/** Brings the disc to the hand, faster and faster, after a round about it for a piece that takes one. */
function comeHome(game: Game, arrow: Arrow, disc: Disc, seconds: number): boolean {
	let { hero } = game;
	let hand = { x: hero.x, y: hero.y - DISC.height };
	let { rounds } = flightOf(game, arrow);
	let far = Math.hypot(hand.x - arrow.x, hand.y - arrow.y);
	if (rounds !== undefined && disc.part === "home" && far <= rounds.radius) {
		enter(arrow, disc, "around");
		disc.from = Math.atan2(arrow.y - hand.y, arrow.x - hand.x);
		return true;
	}
	let speed = Math.hypot(arrow.velocity.x, arrow.velocity.y) + DISC.quickens * seconds;
	let step = speed * seconds;
	if (far <= DISC.catch + step || disc.time > DISC.most) {
		land(game, arrow);
		return false;
	}
	head(arrow, hand, speed);
	arrow.x += arrow.velocity.x * seconds;
	arrow.y += arrow.velocity.y * seconds;
	return true;
}

/** Whether the disc is where its line ends: at its range, at a wall or at the edge of the room. */
function isSpent({ room }: Game, { shot, x, y }: Arrow): boolean {
	let { columns, rows } = sizeOf(room);
	let isOutside = x < 0 || y < 0 || x > columns * TILE || y > rows * TILE;
	return shot!.range <= 0 || isOutside || isWall(room, x, y);
}

/**
 * Moves a disc for a step and cuts whoever it touches.
 * @returns whether it is still in the air: it ends in the hand, or as soon as that hand holds something else.
 */
export function flyDisc(game: Game, arrow: Arrow, seconds: number): boolean {
	let disc = arrow.shot?.disc;
	if (arrow.shot === undefined || disc === undefined) return false;
	if (heldIn(game.progress.gear, arrow.shot.hand)?.item?.id !== disc.item) return false;
	disc.time += seconds;
	let { gathers, rounds } = flightOf(game, arrow);
	let way = directionTo({ x: 0, y: 0 }, arrow.velocity);
	switch (disc.part) {
		case "out": {
			let from = { x: arrow.x, y: arrow.y };
			arrow.x += arrow.velocity.x * seconds;
			arrow.y += arrow.velocity.y * seconds;
			arrow.shot.range -= Math.hypot(arrow.velocity.x, arrow.velocity.y) * seconds;
			let isOver = isSpent(game, arrow);
			if (isOver) Object.assign(arrow, from);
			if (cut(game, arrow, disc, way) || isOver) turnBack(game, arrow, disc);
			return true;
		}
		case "staying":
			if (gathers !== undefined) gather(game, arrow, gathers, seconds);
			if (disc.time % DISC.stay.every < seconds) arrow.shot.struck = new Set();
			cut(game, arrow, disc, way);
			if (disc.time >= disc.stays) turnBack(game, arrow, disc);
			return true;
		case "seeking": {
			let foe = game.room.foes.find(({ id }) => id === disc.seeks);
			let isOver = foe === undefined || arrow.shot.struck.has(foe.id) || disc.time > 1;
			if (isOver) return (enter(arrow, disc, "home"), true);
			let speed = Math.hypot(arrow.velocity.x, arrow.velocity.y);
			head(arrow, { x: foe!.x, y: foe!.y - DISC.height }, speed);
			arrow.x += arrow.velocity.x * seconds;
			arrow.y += arrow.velocity.y * seconds;
			cut(game, arrow, disc, way);
			return true;
		}
		case "around":
			if (rounds === undefined || circle(game, arrow, disc, rounds)) {
				land(game, arrow);
				return false;
			}
			cut(game, arrow, disc, way);
			return true;
		default:
			cut(game, arrow, disc, way);
			return comeHome(game, arrow, disc, seconds);
	}
}
