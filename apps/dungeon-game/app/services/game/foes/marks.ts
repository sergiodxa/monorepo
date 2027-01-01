/**
 * The marks on the floor: where a blow is about to land, when it lands, and the fire or venom that stays
 * there. Each belongs to the foe that made it and goes away with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { sweepAllies } from "../allies/hits";
import { quarryOf } from "../allies/state";
import { trapFoe } from "../below";
import { directionTo } from "../combat";
import { blowOf } from "../last-blow";
import { isBlocked, standingOn } from "../movement";
import { touchAt, touchDetail } from "../styles/detail";
import { leave } from "../world/leavings";

import type { Mark, MarkKind } from "./mind";
import type { DiveMove, RunMove, SlamMove } from "./moves";
import type { Burst } from "./traits";

import { emerge } from "./emerge";
import { mindOf } from "./mind";
import { isLost, isStronger, isUnseen, mouthOf, powerOf } from "./state";
import { strayBlow } from "./stray";
import { quench } from "./traits";

/** The share of its warning a mark follows the character for; the rest is the time to step out. */
const FOLLOWS = 0.55;

/** How far from the character, at least, somebody walks out of a wall. */
const BESIDE = 14;

/** How far from the character somebody who gets away comes out, and how many places that far are used in turn. */
const AWAY = 128;
const SIDES = 9;

/** How close a foe has to be to a blow of its own for a well-timed block to throw it off balance. */
export const WITHIN_REACH = 42;

/** Seconds of warning the floor behind a run gives before it burns. */
const TRAIL_WARNING = 0.25;

/** A mark with what every one has. */
function createMark(foe: Foe, at: Vector, mark: Partial<Mark> & Pick<Mark, "kind">): Mark {
	return {
		radius: 14,
		time: 0,
		lands: 0.5,
		lasts: 0,
		power: powerOf(foe),
		effects: null,
		tied: false,
		follows: false,
		...mark,
		x: at.x,
		y: at.y,
	};
}

/** Which line of a swath a blow belongs to, from 0. */
function lineOf({ count = 1 }: SlamMove, index: number): number {
	return Math.floor(index / count);
}

/** How many blows of a slam land before one, each with its wait: a swath lands a whole line at once. */
function stepsBefore(move: SlamMove, index: number): number {
	return move.shape === "swath" ? lineOf(move, index) : index;
}

/** What a blow of a slam leaves on the floor; a swath only leaves it at the middle of each line. */
function leftBy(move: SlamMove, index: number): SlamMove["leaves"] {
	let { count = 1, leaves, shape } = move;
	return shape === "swath" && index % count !== Math.floor(count / 2) ? undefined : leaves;
}

/** Where each blow of a slam goes, seen from where the foe and the character stand now. */
function spotsOf(foe: Foe, move: SlamMove, hero: Vector, aim: Vector): Vector[] {
	let from = mouthOf(foe);
	let first = move.at === "self" ? from : hero;
	let apart = move.apart ?? move.radius * 2;
	let count = move.count ?? 1;
	if (move.shape === "swath") {
		let lines = move.lines ?? 1;
		return Array.from({ length: lines * count }, (_, index) => {
			let turn = (lineOf(move, index) - (lines - 1) / 2) * (move.turns ?? 0);
			let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
			let distance = apart * ((index % count) + 1);
			return {
				x: from.x + (aim.x * cos - aim.y * sin) * distance,
				y: from.y + (aim.x * sin + aim.y * cos) * distance,
			};
		});
	}
	return Array.from({ length: count }, (_, index) => {
		if (move.shape === "line") {
			let distance = apart * (index + 1);
			return { x: from.x + aim.x * distance, y: from.y + aim.y * distance };
		}
		if (move.shape === "ring") {
			let angle = (index / (move.count ?? 1)) * Math.PI * 2;
			return { x: first.x + Math.cos(angle) * apart, y: first.y + Math.sin(angle) * apart };
		}
		return { x: first.x, y: first.y };
	});
}

/** Shows where a slam will land, at the beginning of its signal. */
export function markSlam(game: Game, foe: Foe, move: SlamMove, aim: Vector): void {
	let gap = move.gap ?? 0;
	let isChase = move.shape === "chase";
	mindOf(foe).marks.push(
		...spotsOf(foe, move, quarryOf(game, foe), aim).map((spot, index) => {
			let leaves = leftBy(move, index);
			let steps = stepsBefore(move, index);
			return createMark(foe, spot, {
				kind: move.mark,
				radius: move.radius + index * (move.widens ?? 0),
				time: isChase ? -steps * gap : 0,
				lands: move.windup + (isChase ? 0 : steps * gap),
				lasts: move.lasts ?? 0,
				power: powerOf(foe, move),
				effects: move.effects ?? null,
				tied: true,
				follows: move.at === "hero" && move.shape !== "ring",
				...(leaves === undefined ? {} : { leaves }),
			});
		}),
	);
}

/** Turns the marks of a slam with the foe that is still aiming it. */
export function aimSlam(game: Game, foe: Foe, move: SlamMove, aim: Vector): void {
	if (move.shape === undefined || move.shape === "chase") return;
	let tied = mindOf(foe).marks.filter((mark) => mark.tied);
	for (let [index, spot] of spotsOf(foe, move, quarryOf(game, foe), aim).entries()) {
		if (tied[index] !== undefined) Object.assign(tied[index], spot);
	}
}

/** Shows the place a dive comes back to, which follows the character for most of it. */
export function markDive(game: Game, foe: Foe, move: DiveMove): Mark {
	let quarry = quarryOf(game, foe);
	let isTravel = move.travels !== undefined;
	let start: Vector = quarry;
	if (move.at === "wall") start = besideWall(game, quarry);
	if (move.at === "away") start = awayFrom(game, quarry, mindOf(foe).attacks);
	let mark = createMark(foe, isTravel ? foe : start, {
		kind: move.mark,
		radius: move.radius,
		lands: move.time,
		power: powerOf(foe, move),
		effects: move.effects ?? null,
		follows: move.at !== "away",
		...(move.radius === 0 ? { isWay: true } : {}),
		...(move.at === "wall" ? { hugs: true } : {}),
		...(isTravel ? { speed: move.travels! } : {}),
	});
	mindOf(foe).marks.push(mark);
	return mark;
}

/**
 * The free place against a wall or a pillar nearest to a point, a step away from it, where somebody could walk out
 * of the stone; the point itself in a room without any.
 */
export function besideWall(game: Game, near: Vector): Vector {
	let { room } = game;
	let best: Vector = { x: near.x, y: near.y };
	let least = Infinity;
	for (let row = 0; row < room.tiles.length; row++) {
		for (let column = 0; column < room.tiles[row]!.length; column++) {
			let isStone = [
				[0, -1],
				[0, 1],
				[-1, 0],
				[1, 0],
			].some(([x, y]) => "#o".includes(room.tiles[row + y!]?.[column + x!] ?? "."));
			if (room.tiles[row]![column] !== "." || !isStone) continue;
			let at = standingOn(column, row);
			let far = Math.hypot(at.x - near.x, at.y - near.y);
			if (far < BESIDE || far >= least || isBlocked(game, at)) continue;
			[best, least] = [at, far];
		}
	}
	return best;
}

/**
 * A free place as far as `AWAY` from a point, on another side of it at each turn; the point itself in a room so
 * full that there is none.
 */
export function awayFrom(game: Game, from: Vector, turn: number): Vector {
	let { room } = game;
	let places = room.tiles.flatMap((row, index) =>
		Array.from(row).flatMap((tile, column) => (tile === "." ? [standingOn(column, index)] : [])),
	);
	let free = places.filter((at) => !isBlocked(game, at));
	let off = (at: Vector): number => Math.abs(Math.hypot(at.x - from.x, at.y - from.y) - AWAY);
	let best = free.sort((one, other) => off(one) - off(other)).slice(0, SIDES);
	return best[(turn * 5) % Math.max(1, best.length)] ?? { x: from.x, y: from.y };
}

/** Moves a mark with whoever its foe goes for: over them, along the walls, or as fast as it digs. */
function follow(game: Game, foe: Foe, mark: Mark, seconds: number): void {
	let quarry = quarryOf(game, foe);
	if (mark.hugs === true) {
		Object.assign(mark, besideWall(game, quarry));
		return;
	}
	if (mark.speed === undefined) {
		mark.x = quarry.x;
		mark.y = quarry.y;
		return;
	}
	let far = Math.hypot(quarry.x - mark.x, quarry.y - mark.y);
	let way = directionTo(mark, quarry);
	let gone = Math.min(far, mark.speed * seconds);
	mark.x += way.x * gone;
	mark.y += way.y * gone;
	if (!isBlocked(game, mark)) Object.assign(foe, { x: mark.x, y: mark.y });
}

/** Leaves fire or venom behind a run. */
export function leaveTrail(foe: Foe, trail: NonNullable<RunMove["trail"]>, move: RunMove): void {
	let { marks } = mindOf(foe);
	let last = marks.at(-1);
	if (last && Math.hypot(last.x - foe.x, last.y - foe.y) < trail.radius * 1.6) return;
	marks.push(
		createMark(foe, foe, {
			...trail,
			lands: TRAIL_WARNING,
			power: powerOf(foe, move) * 0.6,
			effects: move.effects ?? null,
		}),
	);
}

/** Leaves something on the floor under a foe or at a place, with a share of its power and a warning before it hurts. */
export function markPath(
	foe: Foe,
	{ power, ...mark }: Pick<Mark, "kind" | "radius" | "lands" | "lasts" | "power" | "effects">,
	at: Vector = foe,
): void {
	mindOf(foe).marks.push(createMark(foe, at, { ...mark, power: powerOf(foe) * power }));
}

/** The marks an element lands on, which count as spells as they land; what goes on burning after that is the floor. */
export const SPELL_MARKS: ReadonlySet<MarkKind> = new Set<MarkKind>([
	"beam",
	"fire",
	"ice",
	"shade",
	"shock",
	"wave",
]);

/**
 * Lands a hit on the character, and gives it back when they block it just in time from close by. The one
 * who lands from a `dive` comes out of it to take the hit, however far it dived from.
 */
export function strike(
	game: Game,
	foe: Foe,
	{
		direction,
		dive,
		effects,
		isSpell = false,
		power,
	}: {
		direction: Vector;
		dive?: MarkKind;
		isSpell?: boolean;
		power: number;
		effects: Mark["effects"];
	},
): boolean {
	let result = game.strikeHero({
		power,
		direction,
		strong: isStronger(foe),
		isSpell,
		by: blowOf(game.room, foe),
		...(effects === null ? {} : { effects }),
	});
	if (result === "missed") return false;
	quench(game, foe, result);
	if (result === "parried" && dive !== undefined) emerge(game, foe, dive);
	let near = Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y) < WITHIN_REACH;
	if (result !== "dodged" && near) {
		game.answerBlow(foe, direction);
		game.prick(foe, direction);
	}
	if (result !== "parried" || !near) return true;
	foe.action = { kind: "stagger", time: 0, length: 0, push: { x: 0, y: 0 } };
	mindOf(foe).doing = foe.action;
	game.returnHit(foe, direction);
	mindOf(foe).doing = foe.action;
	return true;
}

/**
 * Advances the marks of a foe: they follow, land once, and burn whoever stands on what is left. The one
 * of a dive stays until the foe comes back on top of it.
 */
export function stepMarks(game: Game, foe: Foe, seconds: number): void {
	let mind = mindOf(foe);
	if (mind.marks.length === 0) return;
	let { hero } = game;
	for (let mark of mind.marks) {
		let before = mark.time;
		mark.time += seconds;
		let stops = mark.lands * FOLLOWS;
		if (mark.follows && !isLost(foe) && mark.time < stops) follow(game, foe, mark, seconds);
		else if (mark.speed !== undefined && before < stops)
			Object.assign(mark, { x: foe.x, y: foe.y });
		if (mark.time < mark.lands || mark.isWay === true) continue;
		let isLanding = before < mark.lands;
		if (isLanding) {
			game.emit("slam", mark);
			let { leaves, radius, x, y } = mark;
			if (leaves !== undefined) leave(game.room, { x, y, radius, ...leaves });
		}
		if (!isLanding && mark.lasts === 0) continue;
		strayBlow(game, foe, mark, {
			covers: (one) => Math.hypot(one.x - mark.x, one.y - mark.y) <= mark.radius,
			way: (one) => directionTo(mark, one),
		});
		sweepAllies(
			game,
			(ally) => Math.hypot(ally.x - mark.x, ally.y - mark.y) <= mark.radius,
			(ally) => ({ power: mark.power, direction: directionTo(mark, ally) }),
			foe,
		);
		if (Math.hypot(hero.x - mark.x, hero.y - mark.y) > mark.radius) continue;
		let from = Math.hypot(hero.x - mark.x, hero.y - mark.y) > 4 ? mark : foe;
		strike(game, foe, {
			direction: directionTo(from, hero),
			power: mark.power,
			effects: mark.effects,
			isSpell: isLanding && SPELL_MARKS.has(mark.kind),
			...(isLanding && mark.follows && mind.hidden ? { dive: mark.kind } : {}),
		});
	}
	if (mind.hidden) return;
	mind.marks = mind.marks.filter((mark) => mark.time < mark.lands + mark.lasts);
}

/** Lands a burst that spares nobody on the foes inside it, and on the things the style of the room laid there. */
function spread(game: Game, { damage, effects, foes = 0, power, radius, x, y }: Burst): void {
	if (foes === 0) return;
	touchDetail(game, touchAt({ x, y }, radius, damage));
	for (let foe of game.room.foes.slice()) {
		if (isUnseen(foe) || Math.hypot(foe.x - x, foe.y - y) > radius) continue;
		let direction = directionTo({ x, y }, foe);
		trapFoe(game, foe, {
			power: power * foes,
			direction,
			...(effects === null ? {} : { effects }),
			...(damage === undefined ? {} : { damage }),
		});
	}
}

/** Runs the bursts of the room out, and hits the character once if they are still inside one. */
export function stepBursts(game: Game, seconds: number): void {
	let { hero, room } = game;
	if (room.bursts === undefined || room.bursts.length === 0) return;
	for (let burst of room.bursts.slice()) {
		burst.time += seconds;
		if (burst.time < burst.lands) continue;
		game.emit("slam", burst);
		sweepAllies(
			game,
			(ally) => Math.hypot(ally.x - burst.x, ally.y - burst.y) <= burst.radius,
			(ally) => ({ power: burst.power, direction: directionTo(burst, ally) }),
		);
		spread(game, burst);
		if (Math.hypot(hero.x - burst.x, hero.y - burst.y) > burst.radius) continue;
		let { by, effects, power } = burst;
		game.strikeHero({
			power,
			direction: directionTo(burst, hero),
			strong: true,
			by,
			...(effects === null ? {} : { effects }),
		});
	}
	room.bursts = room.bursts.filter(({ lands, time }) => time < lands);
}
