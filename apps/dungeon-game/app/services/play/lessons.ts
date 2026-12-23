/**
 * Teaches each control the first time it is needed: walking at home, fighting in the dungeon, and the
 * belt when there is something to do with it. Doing it is what ends a lesson, seen or not, and a
 * lesson learned stays learned in every later playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { GameEvent } from "~/app/services/game/types";

/** Every lesson, with the ones that matter most at a given moment first. */
export const LESSONS = ["walk", "item", "swap", "attack", "block", "dodge"] as const;

/** A control the game teaches. */
export type Lesson = (typeof LESSONS)[number];

/** How far the character walks to have learned it, in units of the game. */
const WALK = 28;

/** How long a lesson waits for the player to do it, in seconds on the screen. */
const PATIENCE = 14;

/** The time between a lesson that ends and the next one, in seconds. */
const PAUSE = 0.8;

/** Whether a lesson would help right now. */
function isTimely(lesson: Lesson, { hero, place, progress, weaponsAway }: Game): boolean {
	let { belt, day } = progress;
	switch (lesson) {
		case "walk":
			return (place === "home" || place === "interior") && day === 1;
		case "item":
			return !weaponsAway && hero.wounds > 0 && belt.potions > 0 && belt.selected === "potion";
		case "swap":
			return !weaponsAway && belt.potions > 0 && belt.stones > 0;
		default:
			return !weaponsAway;
	}
}

/** Follows what the player already knows how to do, and picks what to teach next. */
export class Teacher {
	#learned: Set<Lesson>;
	/** The lesson on the screen, or the last one there was. */
	#current: Lesson | null = null;
	#shown = 0;
	#pause = 0;
	#walked = 0;
	/** How far the character had walked when last seen. */
	#before: number | null = null;

	/** Starts from the lessons learned in earlier playthroughs. */
	constructor(learned: ReadonlyArray<Lesson> = []) {
		this.#learned = new Set(learned);
	}

	/** The lessons learned so far, in a fixed order. */
	get learned(): Lesson[] {
		return LESSONS.filter((lesson) => this.#learned.has(lesson));
	}

	/** Notes what the player just did. Answers whether it taught them something new. */
	watch({ hero }: Game, events: ReadonlyArray<GameEvent>): boolean {
		let before = this.#learned.size;
		let { action, guard, walked } = hero;
		this.#walked += Math.max(0, walked - (this.#before ?? walked));
		this.#before = walked;
		if (this.#walked >= WALK) this.#learn("walk");
		if (action.kind === "swing" || action.kind === "spin") this.#learn("attack");
		if (action.kind === "dodge") this.#learn("dodge");
		if (guard !== null) this.#learn("block");
		if (action.kind === "drink") this.#learn("item");
		if (events.some(({ kind }) => kind === "swapped")) this.#learn("swap");
		return this.#learned.size > before;
	}

	/** The lesson to show now, or null when there is nothing to teach. */
	next(game: Game): Lesson | null {
		if (this.#pause > 0) return null;
		return LESSONS.find((lesson) => !this.#learned.has(lesson) && isTimely(lesson, game)) ?? null;
	}

	/**
	 * Counts the time a lesson is on the screen, or the time between two of them when it is null.
	 * Walking waits as long as it takes, since nothing can be done without it. Answers whether the
	 * lesson ran out, which counts as learned.
	 */
	pass(lesson: Lesson | null, seconds: number): boolean {
		if (lesson === null) {
			this.#pause = Math.max(0, this.#pause - seconds);
			return false;
		}
		if (lesson !== this.#current) [this.#current, this.#shown] = [lesson, 0];
		this.#shown += seconds;
		if (lesson === "walk" || this.#shown < PATIENCE) return false;
		this.#learn(lesson);
		return true;
	}

	/** Remembers a lesson, and rests a little when it is the one on the screen. */
	#learn(lesson: Lesson): void {
		if (this.#learned.has(lesson)) return;
		this.#learned.add(lesson);
		if (lesson === this.#current) this.#pause = PAUSE;
	}
}
