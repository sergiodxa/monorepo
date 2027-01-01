/**
 * How a king fights among its own: it stays behind them, calls more, which a hit cuts short, and what it
 * does once it is left alone. Whoever it called gives experience and crystals, never a piece.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Coil } from "../foes/coil";
import type { CallMove } from "../foes/moves";
import type { MonsterCraft } from "../styles/craft";
import type { Foe, FoeSpecies, Room, Vector } from "../types";

import { sicken } from "../ailing";
import { quarryOf } from "../allies/state";
import { openCoil, stepCoil } from "../foes/coil";
import { mindOf } from "../foes/mind";
import { bring, placesAround, walk } from "../foes/perform";
import { companyOf, speedOf } from "../foes/state";
import { lordOf } from "../lords/lords";
import { isBlocked, wayTo } from "../movement";
import { eased } from "../named/named";

import type { KingSpecies } from "./kinds";

import { CHILL, COURT, CUT, FLIGHT } from "./balance";
import { isKing, KINGS } from "./kinds";
import { kingOf } from "./kings";
import { MELTING_CRAFT } from "./melting";
import { reignAt } from "./reign";

/** Where a servant of a king fell, and who it was. */
export interface Grave extends Vector {
	species: FoeSpecies;
}

/** The servants of each king that lie on the floor, which only the ones that raise them count. */
const GRAVES = new WeakMap<Foe, Grave[]>();

/** The most bones that lie around a king; the oldest are the first to go. */
const BONES = 12;

/** How close to the character none of the fallen gets up. */
const CLEAR = 30;

/** The king of a room, or null without one. */
export function kingHere({ foes }: Room): Foe | null {
	return foes.find(({ species }) => isKing(species)) ?? null;
}

/** The bones a king can raise, the last ones to fall at the end. */
export function gravesOf(king: Foe): ReadonlyArray<Grave> {
	return GRAVES.get(king) ?? [];
}

/** Whether a king or a lord of an element is calling its own, from the warning until they come. */
export function isCalling(foe: Foe): boolean {
	let { action, species } = foe;
	let ruler = kingOf(species) ?? lordOf(species);
	if (ruler === null || (action.kind !== "windup" && action.kind !== "act")) return false;
	let { moves, phases = [] } = ruler.species;
	let all = [...moves, ...phases.flatMap((phase) => phase.moves)];
	return all.some(({ id, kind }) => id === action.move && kind === "call");
}

/** Whether there is room for one more beside a king. */
export function canSummon({ floor, room }: Game): boolean {
	return room.foes.length - 1 < reignAt(floor).court;
}

/** Takes the last of the fallen that can get up, away from the character, out of the bones of a king. */
function wake(game: Game, king: Foe, count: number): Grave[] {
	let graves = GRAVES.get(king) ?? [];
	let { hero } = game;
	let ready = graves.filter(
		(at) => !isBlocked(game, at) && Math.hypot(at.x - hero.x, at.y - hero.y) > CLEAR,
	);
	let risen = ready.slice(-count);
	GRAVES.set(
		king,
		graves.filter((grave) => !risen.includes(grave)),
	);
	return risen;
}

/**
 * Brings the servants of a call, as many as there is room for: the fallen where they lie, for a king that
 * raises them, and the rest around it, each of its court in turn.
 */
export function summon(game: Game, king: Foe, { brings = [] }: CallMove): void {
	let { court, raises = false } = kingOf(king.species)!;
	let { room } = game;
	let mind = mindOf(king);
	let count = Math.max(
		0,
		Math.min(brings.length, reignAt(game.floor).court - (room.foes.length - 1)),
	);
	let coming = raises ? wake(game, king, count) : [];
	let places = placesAround(game, king);
	for (let index = 0; coming.length < count; index++) {
		let turn = mind.calls * brings.length + index;
		coming.push({ ...(places[index] ?? king), species: court[turn % court.length]! });
	}
	mind.calls++;
	let before = room.foes.length;
	bring(
		game,
		coming.map(({ species, x, y }) => ({ species, at: { x, y } })),
	);
	for (let servant of room.foes.slice(before)) {
		servant.isSpawned = true;
		servant.serves = true;
		enlist(servant, game.floor);
		game.emit("emerged", servant);
	}
}

/** Has a foe fight for a king: gently on the first floors, where so many at once would be a wall, and harder than its species below. */
export function enlist(foe: Foe, floor: number): Foe {
	foe.might *= reignAt(floor).serving;
	return foe;
}

/** Notes where a foe fell beside a king that can get it up again. */
export function noteGrave({ room }: Game, { species, x, y }: Foe): void {
	let king = kingHere(room);
	let known = king === null ? null : kingOf(king.species);
	if (king === null || known?.raises !== true || !known.court.includes(species)) return;
	GRAVES.set(king, [...gravesOf(king), { species, x, y }].slice(-BONES));
}

/** Sends away whoever a king called, once the character leaves its room. The garrison of any other room stays. */
export function dismiss(room: Room): void {
	let king = kingHere(room);
	if (king !== null) GRAVES.delete(king);
	if (king === null && room.world?.kind !== "court") return;
	if (room.foes.some(({ serves }) => serves === true))
		room.foes = room.foes.filter(({ serves }) => serves !== true);
}

/** The middle of some foes. */
function middleOf(foes: ReadonlyArray<Foe>): Vector {
	let sum = foes.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 });
	return { x: sum.x / foes.length, y: sum.y / foes.length };
}

/** Goes to the far side of its servants, so they stand between it and whoever comes for it. */
function hide(game: Game, king: Foe, court: ReadonlyArray<Foe>, seconds: number): void {
	let quarry = quarryOf(game, king);
	let middle = middleOf(court);
	let away = Math.hypot(middle.x - quarry.x, middle.y - quarry.y) || 1;
	let place = {
		x: middle.x + ((middle.x - quarry.x) / away) * COURT.behind,
		y: middle.y + ((middle.y - quarry.y) / away) * COURT.behind,
	};
	let far = Math.hypot(place.x - king.x, place.y - king.y);
	if (far < 10 || isBlocked(game, place)) return;
	let way = { x: (place.x - king.x) / far, y: (place.y - king.y) / far };
	walk(game, king, way, speedOf(king), seconds);
}

/** Backs away from the character, along the wall once it reaches one. */
function backOff(game: Game, king: Foe, toHero: Vector, seconds: number): void {
	let mind = mindOf(king);
	let speed = speedOf(king) * 1.15;
	if (!walk(game, king, { x: -toHero.x, y: -toHero.y }, speed, seconds)) return;
	let along = { x: -toHero.y * mind.way, y: toHero.x * mind.way };
	if (walk(game, king, along, speed, seconds)) mind.way = -mind.way;
}

/**
 * How a king moves between its attacks: behind its own while it has any. Alone, one that flees runs until
 * it has to stop for breath, open to any blow, and any other keeps its distance.
 */
export function holdCourt(
	game: Game,
	king: Foe,
	{ distance, seconds, toHero }: { distance: number; toHero: Vector; seconds: number },
): void {
	let mind = mindOf(king);
	let court = companyOf(game, king);
	if (distance < COURT.near) {
		if (court.length === 0 && kingOf(king.species)?.flees === true) {
			mind.fleeing += seconds;
			if (mind.fleeing >= FLIGHT.runs) {
				mind.fleeing = 0;
				king.action = { kind: "rest", time: 0, length: FLIGHT.breath };
				return;
			}
		}
		return backOff(game, king, toHero, seconds);
	}
	if (court.length > 0) return hide(game, king, court, seconds);
	if (distance > COURT.far)
		walk(game, king, wayTo(game.room, king, quarryOf(game, king)), speedOf(king), seconds);
}

/** Cuts the call of a king short with the hit that is about to land, which finds it open. */
function cut(game: Game, king: Foe): void {
	if (!isCalling(king)) return;
	let { move } = king.action as { move: string };
	let mind = mindOf(king);
	mind.cooldowns.set(move, CUT.again);
	king.action = { kind: "rest", time: 0, length: CUT.open };
	mind.doing = king.action;
	game.emit("call-cut", king);
}

/** What every king does that no other foe does. */
const CRAFT: MonsterCraft = {
	take(game, foe, hit) {
		cut(game, foe);
		return hit;
	},
};

/** Slows the character while they stand in the cold around a king. */
const CHILLING_CRAFT: MonsterCraft = {
	...CRAFT,
	step(game, foe) {
		let { hero } = game;
		let isNear = Math.hypot(hero.x - foe.x, hero.y - foe.y) < CHILL.reach;
		if (isNear) sicken(hero, eased(game, { slow: CHILL.slow }, "ice"));
		return false;
	},
};

/** Holds whoever a king catches in its coil until they roll out of it or hit it. */
function coilingCraft(coil: Coil): MonsterCraft {
	return {
		step: (game, foe, seconds) => stepCoil(game, foe, coil, seconds),
		take(game, foe, hit) {
			openCoil(foe);
			cut(game, foe);
			return hit;
		},
	};
}

/** What a king does on its own. */
function craftFor(name: KingSpecies): MonsterCraft {
	if (name === "slime-king") return MELTING_CRAFT;
	let { chills = false, coils } = kingOf(name)!;
	if (coils !== undefined) return coilingCraft(coils);
	return chills ? CHILLING_CRAFT : CRAFT;
}

/** What each king does on its own. */
export const KING_CRAFTS = Object.fromEntries(KINGS.map((name) => [name, craftFor(name)]));
