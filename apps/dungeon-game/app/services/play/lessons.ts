/**
 * Teaches each control the first time it is needed: walking where the first day begins, fighting in the dungeon, and the
 * belt or a grimoire when there is something to do with it. Doing it is what ends a lesson, seen or
 * not, and a lesson learned stays learned in every later playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { Game } from "~/app/services/game/engine";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { Magic } from "~/app/services/game/magic/magic";
import type { SpellId } from "~/app/services/game/magic/spells";
import type { GameEvent, Progress } from "~/app/services/game/types";

import { ALLIES } from "~/app/services/game/allies/kinds/index";
import { BELT_ITEMS, countOf } from "~/app/services/game/belt";
import { HANDS, isStack } from "~/app/services/game/items";
import { knownSpell } from "~/app/services/game/magic/progress";
import { needsChant } from "~/app/services/game/magic/spells";
import { riddenBy } from "~/app/services/game/mounts/riding";
import { waitingIn } from "~/app/services/game/pack";
import { guardHand } from "~/app/services/game/weapons/hands";

import type { Device } from "./input";

import { hasSpells, sendsOf } from "./magic-view";
import { shoots } from "./touch-view";

/** Every lesson, with the ones that matter most at a given moment first. */
export const LESSONS = [
	"walk",
	"item",
	"swap",
	"attack",
	"block",
	"dodge",
	"chant",
	"cast",
	"send",
	"hold",
	"aim",
	"read",
	"pick",
] as const;

/** A control the game teaches. */
export type Lesson = (typeof LESSONS)[number];

/** A spell to teach with, and its place. */
export interface TaughtSpell {
	slot: number;
	spell: SpellId;
}

/** How far the character walks to have learned it, in units of the game. */
const WALK = 28;

/** How long a lesson waits for the player to do it, in seconds on the screen. */
const PATIENCE = 14;

/** The time between a lesson that ends and the next one, in seconds. */
const PAUSE = 0.8;

/** The first place whose spell a lesson can teach with: one with a chant, or one without. */
export function spellTaught({ progress }: Magic, lesson: "cast" | "chant"): TaughtSpell | null {
	for (let [slot, known] of progress.slots.entries()) {
		if (known === null) continue;
		let hasChant = needsChant(known.spell);
		if (hasChant === (lesson === "chant")) return { slot, spell: known.spell };
	}
	return null;
}

/** The first place whose button sends an ally now, to teach with. */
export function allyTaught(game: Game): (TaughtSpell & { ally: AllyKind }) | null {
	for (let [slot, ally] of sendsOf(game).entries()) {
		if (ally !== null) return { slot, ally, spell: ALLIES[ally].spell };
	}
	return null;
}

/** Whether the bag has a grimoire of a spell the character has yet to learn. */
function hasBookToRead({ bag, magic }: Progress): boolean {
	return bag.items.some(
		(item) => item.type === "grimoire" && knownSpell(magic, item.spell) === null,
	);
}

/** Whether a lesson would help right now. */
function isTimely(lesson: Lesson, game: Game, device: Device): boolean {
	let { hero, magic, place, progress, weaponsAway } = game;
	let { belt, day } = progress;
	switch (lesson) {
		case "walk":
			return place !== "town" && day === 1 && hero.wounds === 0;
		case "item":
			return !weaponsAway && hero.wounds > 0 && belt.potions > 0 && belt.selected === "potion";
		case "swap":
			return !weaponsAway && BELT_ITEMS.filter((item) => countOf(belt, item) > 0).length > 1;
		case "chant":
			return !weaponsAway && spellTaught(magic, lesson) !== null;
		case "cast":
			return !weaponsAway && spellTaught(magic, lesson) !== null;
		case "send":
			return !weaponsAway && allyTaught(game) !== null;
		case "hold":
			return (
				!weaponsAway &&
				(hasSpells(magic.progress) || HANDS.some((hand) => shoots(progress.gear, hand)))
			);
		case "aim":
			return isTimely("hold", game, device) && device === "gamepad";
		case "block":
			return !weaponsAway && riddenBy(hero) === null && guardHand(progress.gear) !== null;
		case "dodge":
			return !weaponsAway && riddenBy(hero) === null;
		case "read":
			return hasBookToRead(progress);
		case "pick":
			return place === "floor" && game.isCalm && waitingIn(game.room).length > 0;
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
	watch(
		{ aim, hero, magic, reading }: Game,
		events: ReadonlyArray<GameEvent>,
		spells: ReadonlyArray<SpellEvent> = [],
	): boolean {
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
		if (events.some(({ kind }) => kind === "ally-sent")) this.#learn("send");
		for (let { kind, spell } of spells) {
			if (kind === "cast") this.#learn(needsChant(spell) ? "chant" : "cast");
		}
		if (magic.aimed?.isChosen === true || aim.bow.isChosen) this.#learn("hold");
		if (aim.stick !== null) this.#learn("aim");
		if (
			events.some(({ item, kind }) => kind === "looted" && item !== undefined && !isStack(item))
		) {
			this.#learn("pick");
		}
		if (reading !== null) this.#learn("read");
		return this.#learned.size > before;
	}

	/** The lesson to show now, or null when there is nothing to teach. */
	next(game: Game, device: Device = "keyboard"): Lesson | null {
		if (this.#pause > 0) return null;
		return (
			LESSONS.find((lesson) => !this.#learned.has(lesson) && isTimely(lesson, game, device)) ?? null
		);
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
