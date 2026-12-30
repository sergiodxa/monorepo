/**
 * A scripted player for the tests of the foes: it fights only from what the page shows, meaning the
 * signals, the marks on the floor and the arrows in the air. It answers some of them late and misses
 * others, as a person does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../services/game/engine";
import type { Mark } from "../services/game/foes/mind";
import type { Controls, Foe, Vector } from "../services/game/types";

import { FIXED_STEP } from "../services/game/balance";
import { directionTo, FACINGS, facingOf } from "../services/game/combat";
import { isClear, sizeOf, TILE } from "../services/game/floor";
import { mindOf } from "../services/game/foes/mind";
import {
	isAwake,
	isBeaten,
	isDodging,
	isGuarding,
	isTired,
	moveOf,
} from "../services/game/foes/state";
import { wayTo } from "../services/game/movement";

/** What the player holds when it does nothing. */
const REST: Controls = {
	move: { x: 0, y: 0 },
	right: false,
	left: false,
	dodge: false,
	run: false,
	item: false,
};

/**
 * When it rolls, in seconds before the hit and with how much error; the stamina it keeps for a roll;
 * and the share of the attacks it does not see coming.
 */
const PLAY = { late: 0.14, error: 0.12, walks: 0.5, reserve: 34, rested: 68, misses: 0.2 } as const;

/** Something about to hit the character: when, and the way out. */
interface Danger {
	/** What it comes from, which is noticed or missed once. */
	source: object | string;
	/** Seconds left. */
	left: number;
	way: Vector;
}

/** A direction at right angles to another, toward the middle of the room. */
function aside({ hero, room }: Game, direction: Vector): Vector {
	let way = { x: -direction.y, y: direction.x };
	let { columns, rows } = sizeOf(room);
	let middle = { x: (columns * TILE) / 2 - hero.x, y: (rows * TILE) / 2 + 20 - hero.y };
	return way.x * middle.x + way.y * middle.y >= 0 ? way : { x: -way.x, y: -way.y };
}

/** Plays a game until the room is won or lost. */
export class ScriptedPlayer {
	/** Seconds played. */
	time = 0;
	/** Everything that happened, by how many times. */
	readonly events: Record<string, number> = {};
	#isResting = false;
	#tick = 0;
	#random: SeededRandom;
	/** When it rolls away from each danger, or null for one it missed. */
	#answers = new Map<object | string, number | null>();

	/** Sits down to play a game; the seed decides which attacks it misses, a share of all of them. */
	constructor(
		readonly game: Game,
		seed = 1,
		readonly misses: number = PLAY.misses,
	) {
		this.#random = createRandom(`player-${seed}`);
	}

	/** Fights until nobody is left, the character falls or the time runs out; answers whether it won. */
	fight(seconds: number): boolean {
		while (this.time < seconds) {
			this.step();
			if (this.game.hero.action.kind === "fallen") return false;
			let { bursts = [], foes } = this.game.room;
			if (foes.every(isBeaten) && bursts.length === 0) return true;
		}
		return false;
	}

	/** Plays one step. */
	step(): void {
		this.#tick++;
		this.time += FIXED_STEP;
		this.game.step({ ...REST, ...this.#decide() });
		for (let { kind } of this.game.takeEvents()) this.events[kind] = (this.events[kind] ?? 0) + 1;
	}

	/** Chooses what to hold now. */
	#decide(): Partial<Controls> {
		let { hero } = this.game;
		let isTap = this.#tick % 6 === 0;
		let danger = this.#dangers()
			.filter(({ source }) => this.#answerTo(source) !== null)
			.sort((a, b) => a.left - b.left)[0];
		if (danger !== undefined && danger.left < PLAY.walks) {
			if (danger.left > (this.#answerTo(danger.source) ?? 0)) return { move: danger.way };
			return { move: danger.way, dodge: this.#tick % 2 === 0 };
		}
		let foes = this.game.room.foes.filter((foe) => !isBeaten(foe) && !isDodging(foe));
		let target = foes.sort((a, b) => this.#worth(a) - this.#worth(b))[0];
		if (target === undefined) return {};
		let distance = Math.hypot(target.x - hero.x, target.y - hero.y);
		let away = directionTo(target, hero);
		if (hero.wounds > 0 && hero.potions > 0 && distance > 90 && danger === undefined) {
			return { item: isTap };
		}
		if (hero.stamina < PLAY.reserve) this.#isResting = true;
		if (hero.stamina > PLAY.rested) this.#isResting = false;
		if (this.#isResting && !this.#isOpen(target)) return distance < 70 ? { move: away } : {};
		return this.#attack(target, { away, distance, isTap });
	}

	/** When it rolls away from something, decided the first time it sees it; null when it does not. */
	#answerTo(source: object | string): number | null {
		let known = this.#answers.get(source);
		if (known !== undefined) return known;
		let error = this.#random.float(-PLAY.error, PLAY.error);
		let answer = this.#random.bool(this.misses) ? null : Math.max(0.02, PLAY.late + error);
		this.#answers.set(source, answer);
		return answer;
	}

	/** Walks up to a foe, around its shield when it has one, and strikes it. */
	#attack(
		target: Foe,
		{ away, distance, isTap }: { away: Vector; distance: number; isTap: boolean },
	): Partial<Controls> {
		let { hero, room } = this.game;
		let to = { x: -away.x, y: -away.y };
		let front = FACINGS[target.facing];
		let isInFront = away.x * front.x + away.y * front.y > 0.3;
		if (isGuarding(target) && isInFront && distance < 60) {
			let side = away.x * -front.y + away.y * front.x >= 0 ? 1 : -1;
			let goal = { x: target.x - front.y * side * 22, y: target.y + front.x * side * 22 };
			let around = directionTo(hero, goal);
			let stuck = this.#tick % 240 > 150;
			if (!stuck) return { move: around };
		}
		if (distance > 25 || !isClear(room, hero, target)) {
			return { move: wayTo(room, hero, target), run: distance > 90 && hero.stamina > 80 };
		}
		let looks = facingOf(to) === hero.facing;
		return { move: to, right: isTap && (looks || distance < 10) };
	}

	/** How much a foe is worth going for: the open and the close first, and those behind a shield last. */
	#worth(foe: Foe): number {
		let { hero } = this.game;
		let distance = Math.hypot(foe.x - hero.x, foe.y - hero.y);
		return distance + (isGuarding(foe) ? 50 : 0) - (this.#isOpen(foe) ? 40 : 0);
	}

	/** Whether a foe cannot answer right now. */
	#isOpen(foe: Foe): boolean {
		return foe.action.kind === "stagger" || foe.action.kind === "rest" || isTired(foe);
	}

	/** Everything on its way to the character, from what can be seen. */
	#dangers(): Danger[] {
		let { arrows, room } = this.game;
		let dangers: Danger[] = [];
		for (let foe of room.foes) {
			if (!isAwake(foe)) continue;
			let danger = this.#dangerOf(foe);
			if (danger !== null) dangers.push(danger);
			dangers.push(...mindOf(foe).marks.flatMap((mark) => this.#dangerUnder(mark)));
		}
		dangers.push(...(room.bursts ?? []).flatMap((burst) => this.#dangerUnder(burst)));
		for (let arrow of arrows) {
			if (!arrow.returned) dangers.push(...this.#dangerFrom(arrow, arrow, arrow.velocity));
		}
		for (let thing of room.throws ?? []) {
			if (!thing.comes || thing.turned || thing.struck) continue;
			let { flies, from, to } = thing;
			let velocity = { x: (to.x - from.x) / flies, y: (to.y - from.y) / flies };
			dangers.push(...this.#dangerFrom(from, thing, velocity));
		}
		return dangers;
	}

	/** The danger of something that flies straight, when it will pass over the character. */
	#dangerFrom(source: object, at: Vector, velocity: Vector): Danger[] {
		let { hero } = this.game;
		let speed = Math.hypot(velocity.x, velocity.y);
		if (speed === 0) return [];
		let way = { x: velocity.x / speed, y: velocity.y / speed };
		let [x, y] = [hero.x - at.x, hero.y - 4 - at.y];
		let along = x * way.x + y * way.y;
		let off = x * -way.y + y * way.x;
		if (along < -4 || Math.abs(off) > 13) return [];
		let side = off >= 0 ? 1 : -1;
		let out = { x: -way.y * side, y: way.x * side };
		return [{ source, left: Math.max(0, along - 9) / speed, way: out }];
	}

	/** The danger of a mark on the floor, when the character stands in it and it no longer follows them. */
	#dangerUnder(mark: Mark): Danger[] {
		let { hero } = this.game;
		let distance = Math.hypot(mark.x - hero.x, mark.y - hero.y);
		if (mark.time < 0 || distance > mark.radius + 6) return [];
		if (mark.follows && mark.time < mark.lands * 0.55) return [];
		let left = Math.max(0, mark.lands - mark.time);
		let way = distance < 3 ? aside(this.game, FACINGS[hero.facing]) : directionTo(mark, hero);
		return [{ source: mark, left, way }];
	}

	/** The attack of a foe that will reach the character, or null when there is none. */
	#dangerOf(foe: Foe): Danger | null {
		let { hero } = this.game;
		let { action } = foe;
		if (action.kind !== "windup" && action.kind !== "charge" && action.kind !== "act") return null;
		let move = moveOf(this.game, foe, action.move);
		let [x, y] = [hero.x - foe.x, hero.y - foe.y];
		let distance = Math.hypot(x, y);
		let signal = action.kind === "windup" ? move.windup - action.time : 0;
		if (move.kind === "run" && action.kind !== "act") {
			let along = x * action.aim.x + y * action.aim.y;
			let off = Math.abs(x * -action.aim.y + y * action.aim.x);
			let touch = (move.touch ?? 12) + 4;
			if (action.kind === "charge" && action.struck) return null;
			if (along < -touch || off > touch || along > move.time * move.speed + touch) return null;
			let left = signal + Math.max(0, along - touch) / move.speed;
			return {
				source: `${foe.id}/${mindOf(foe).attacks}`,
				left,
				way: aside(this.game, action.aim),
			};
		}
		if (move.kind !== "sweep") return null;
		let reach = move.reach + (move.step ?? 0) * move.time;
		if (distance > reach + 4) return null;
		if (action.kind === "act" && mindOf(foe).struck > 0) return null;
		return {
			source: `${foe.id}/${mindOf(foe).attacks}`,
			left: signal + (action.kind === "windup" ? move.time * 0.2 : 0),
			way: directionTo(foe, hero),
		};
	}
}
