/**
 * What a hired companion warns of, played through the steps of a trip: when they say it, how often, what they
 * leave unsaid and that somebody who goes alone hears nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";

import { createFight, run } from "../../../test/foes";
import { FIXED_STEP, WORN_FROM } from "../balance";
import { NO_CONTROLS } from "../engine";
import { createFoe } from "../foes/create";

import { VOICE, WARNINGS } from "./balance";
import { joinEscort } from "./escorts";
import { createCompanion } from "./mate";

/** The moments that warn of something. */
const WARNS = new Set(["worn-armor", "worn-weapon", "last-potion"]);

/** A quiet room, with somebody hired beside the character. */
function goWith(who: "adventurer-1" | "adventurer-2" | null = "adventurer-1"): Game {
	let game = createFight([]);
	if (who !== null) game.allies.push(createCompanion(who, { x: 180, y: 160 }, "test"));
	run(game, 0.1);
	return game;
}

/** Plays some seconds and gives the warnings heard in them. */
function hear(game: Game, seconds: number): string[] {
	let heard: string[] = [];
	for (let left = Math.round(seconds / FIXED_STEP); left > 0; left--) {
		let before = game.voices.said;
		game.step(NO_CONTROLS);
		let moment = game.voices.now?.moment ?? "";
		if (game.voices.said > before && WARNS.has(moment)) heard.push(moment);
	}
	return heard;
}

/** Leaves a piece one step from breaking. */
function wear(game: Game, slot: "body" | "left" | "right"): void {
	(game.progress.gear[slot] as { condition: number }).condition = WORN_FROM / 2;
}

describe("a piece about to break", () => {
	test("is told once, armor and weapon apart, with a good while between them", () => {
		let game = goWith();
		wear(game, "body");
		wear(game, "right");

		expect(hear(game, 1)).toEqual(["worn-armor"]);
		expect(hear(game, WARNINGS.every - 2)).toEqual([]);
		expect(hear(game, 3)).toEqual(["worn-weapon"]);
		expect(hear(game, WARNINGS.every * 2)).toEqual([]);
	});

	test("is told together with the rest of the armor, shield included", () => {
		let game = goWith();
		wear(game, "body");
		wear(game, "left");

		expect(hear(game, WARNINGS.every * 2.5)).toEqual(["worn-armor"]);
	});

	test("is told again after somebody mended it and it wore down once more", () => {
		let game = goWith();
		wear(game, "body");
		hear(game, 1);
		(game.progress.gear.body as { condition: number }).condition = 1;
		expect(hear(game, WARNINGS.every)).toEqual([]);
		wear(game, "body");

		expect(hear(game, 1)).toEqual(["worn-armor"]);
	});
});

describe("the last potion", () => {
	test("is told once the belt goes down to one, and never again until there were more", () => {
		let game = goWith();
		game.progress.belt.potions = 1;
		expect(hear(game, WARNINGS.every * 2)).toEqual(["last-potion"]);

		game.progress.belt.potions = 0;
		hear(game, 1);
		game.progress.belt.potions = 1;
		expect(hear(game, WARNINGS.every)).toEqual([]);

		game.progress.belt.potions = 3;
		hear(game, 1);
		game.progress.belt.potions = 1;
		expect(hear(game, 1)).toEqual(["last-potion"]);
	});

	test("goes unsaid for a character who set out with one", () => {
		let game = createFight([]);
		game.progress.belt.potions = 1;
		game.allies.push(createCompanion("adventurer-1", { x: 180, y: 160 }, "test"));

		expect(hear(game, WARNINGS.every)).toEqual([]);
	});

	test("goes unsaid when it was drunk before anybody could tell", () => {
		let game = goWith();
		game.voices.quiet = 0;
		game.progress.belt.potions = 1;
		hear(game, VOICE.every / 2);
		game.progress.belt.potions = 0;

		expect(hear(game, VOICE.every)).toEqual([]);
	});
});

describe("a warning waits", () => {
	test("for the room to be quiet", () => {
		let game = goWith();
		let foe = createFoe(1, "skeleton", { x: 160, y: 60 }, { floor: 1 });
		foe.life = 1000;
		foe.action = { kind: "stagger", time: 0, length: 600, push: { x: 0, y: 0 } };
		game.room.foes = [foe];
		wear(game, "body");
		expect(hear(game, 5)).toEqual([]);

		game.room.foes = [];
		expect(hear(game, 5)).toEqual(["worn-armor"]);
	});

	test("for the last words to be long gone", () => {
		let game = goWith();
		game.voices.quiet = 0;
		wear(game, "body");

		expect(hear(game, VOICE.every - 1)).toEqual([]);
		expect(hear(game, 2)).toEqual(["worn-armor"]);
	});
});

describe("nobody warns", () => {
	test("a character who goes alone", () => {
		let game = goWith(null);
		wear(game, "body");
		game.progress.belt.potions = 1;

		expect(hear(game, WARNINGS.every)).toEqual([]);
	});

	test("from their knees", () => {
		let game = goWith();
		game.allies[0]!.life = 0;
		game.allies[0]!.action = { kind: "kneel", time: 0 };
		wear(game, "body");

		expect(hear(game, 1)).toEqual([]);
	});

	test("when it is somebody met below, in a fight of their own", () => {
		let game = goWith(null);
		let stranger = createCompanion("adventurer-1", { x: 180, y: 160 }, "test");
		stranger.mate.met = { calm: 0 };
		game.allies.push(stranger);
		wear(game, "body");

		expect(hear(game, 1)).toEqual([]);
	});

	test("when it is a neighbor being taken to a floor", () => {
		let game = goWith(null);
		joinEscort(game, "neighbor-1");
		wear(game, "body");

		expect(hear(game, WARNINGS.every)).toEqual([]);
	});
});

test("two companions take turns to warn", () => {
	let game = goWith();
	game.allies.push(createCompanion("adventurer-2", { x: 140, y: 160 }, "test"));
	wear(game, "body");
	hear(game, 1);
	let first = game.voices.now!.who;
	wear(game, "right");
	hear(game, WARNINGS.every - 0.5);

	expect(game.voices.now!.moment).toBe("worn-weapon");
	expect(game.voices.now!.who).not.toBe(first);
});
