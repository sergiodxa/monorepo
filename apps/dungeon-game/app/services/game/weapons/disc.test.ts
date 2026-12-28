/**
 * The chakram: a line through everyone, the turn at its end or at a wall, the way back that nothing
 * stops, the empty hand meanwhile, and what each piece with a name does on that way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Foe, UniqueId } from "../types";

import { arena, CENTER, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { FIXED_STEP } from "../balance";
import { SCREEN } from "../floor";
import { plainShield, plainWeapon } from "../gear";

import { DISC, isAway } from "./disc";
import { SHOTS } from "./moves";

let { least } = SHOTS.chakram.chain[0]!.time;
let { full } = SHOTS.chakram.chain[0]!.time;

/** A character with a chakram and a shield, in an empty room with the given foes. */
function thrower(foes: Foe[] = [], unique: UniqueId | null = null): Game {
	let right = { ...weapon("chakram"), unique };
	return arena({ right, left: plainShield("shield", "wood") }, foes);
}

/** Foes that stand still for as long as a test lasts, some pixels to the right of the character. */
function still(...ahead: number[]): Foe[] {
	return ahead.map((far, index) => {
		let foe = sturdy(dummy(index + 1, far));
		foe.action = { kind: "rest", time: 0, length: 99 };
		return foe;
	});
}

/** Writes down whom the character strikes from now on, by their ids. */
function watch(game: Game): number[] {
	let struck: number[] = [];
	let strike = game.strikeFoe.bind(game);
	game.strikeFoe = (foe, hit) => {
		struck.push(foe.id);
		return strike(foe, hit);
	};
	return struck;
}

/** Everyone one throw strikes, by their ids. */
function reached(game: Game): Set<number> {
	let struck = watch(game);
	toss(game);
	untilCaught(game);
	return new Set(struck);
}

/** Throws after some seconds of holding the button, and lets it leave the hand. */
function toss(game: Game, seconds = 0.02): void {
	hold(game, { right: true }, seconds);
	hold(game, {}, least);
}

/** Runs until the hand has its chakram again, answering the seconds and the farthest it went. */
function untilCaught(game: Game, controls = {}): { seconds: number; far: number } {
	let [seconds, far] = [0, 0];
	while (isAway(game, "right") && seconds < 9) {
		far = Math.max(far, ...game.arrows.map(({ x }) => x - CENTER.x));
		hold(game, controls, FIXED_STEP);
		seconds += FIXED_STEP;
	}
	return { seconds, far };
}

describe("the flight of a chakram", () => {
	test("cuts everyone in its line on the way out, and again on the way back", () => {
		let foes = still(40, 70, 95);
		let game = thrower(foes);
		let hits = watch(game);
		toss(game);
		untilCaught(game);
		expect(hits.slice(0, 3)).toEqual([1, 2, 3]);
		expect(new Set(hits.slice(3))).toEqual(new Set([1, 2, 3]));
	});

	test("turns at its range, and farther away when it was wound up, where it stays for a moment", () => {
		let [quick, whole] = [0.02, full + 0.05].map((seconds) => {
			let game = thrower();
			toss(game, seconds);
			return untilCaught(game);
		});
		expect(quick!.far).toBeGreaterThan(95);
		expect(quick!.far).toBeLessThan(125);
		expect(whole!.far).toBeGreaterThan(quick!.far + 25);
		expect(whole!.seconds).toBeGreaterThan(quick!.seconds + 0.5);
	});

	test("turns at a wall, and comes back to the hand", () => {
		let game = thrower();
		game.hero.x = SCREEN.width - 60;
		toss(game);
		let { seconds } = untilCaught(game);
		expect(seconds).toBeLessThan(1);
		expect(isAway(game, "right")).toBe(false);
	});

	test("reaches a character who walks away or rolls meanwhile", () => {
		let game = thrower();
		toss(game);
		hold(game, { dodge: true, move: { x: -1, y: 0 } }, FIXED_STEP);
		let { seconds } = untilCaught(game, { move: { x: -1, y: 0 } });
		expect(seconds).toBeLessThan(DISC.most);
	});
});

describe("the hand of a chakram", () => {
	test("has nothing to throw until it is back, and throws again if its button is held", () => {
		let game = thrower();
		toss(game);
		hold(game, {}, 0.2);
		press(game, "right");
		expect(game.hero.action.kind).toBe("free");
		expect(game.arrows).toHaveLength(1);
		untilCaught(game, { right: true });
		hold(game, { right: true }, 0.05);
		expect(game.hero.action).toMatchObject({ kind: "charge", weapon: "chakram" });
	});

	test("has it again after another room, and after another weapon", () => {
		let game = thrower();
		toss(game);
		game.progress.gear.right = plainWeapon("other", "iron", "dagger");
		hold(game, {}, FIXED_STEP);
		expect(game.arrows).toEqual([]);

		let left = thrower();
		toss(left);
		left.arrows = [];
		expect(isAway(left, "right")).toBe(false);
	});

	test("flashes when it catches the last throw of the chain, and then a far one is ready", () => {
		let game = thrower();
		for (let step = 0; step < 3; step++) {
			expect(game.hero.link ?? null).toBeNull();
			toss(game);
			untilCaught(game);
			hold(game, {}, FIXED_STEP);
		}
		expect(game.hero.link).toMatchObject({ hand: "right" });
		press(game, "right", 0.05);
		expect(game.arrows[0]?.shot).toMatchObject({ isFull: true });
	});
});

describe("the chakrams with a name", () => {
	test("the disc of Hyacinthus draws in the foes around where it turns", () => {
		let foes = still(40, 100);
		let foe = foes[1]!;
		foe.y += 40;
		let from = foe.y;
		expect(reached(thrower(foes))).toEqual(new Set([1]));
		expect(reached(thrower(foes, "hyacinthus"))).toEqual(new Set([1, 2]));
		expect(foe.y).toBeLessThan(from - 15);
	});

	test("the disc of Perseus goes for one more foe on its way back", () => {
		let foes = still(60, 60);
		foes[1]!.y += 60;
		expect(reached(thrower(foes))).toEqual(new Set([1]));
		expect(reached(thrower(foes, "acrisius"))).toEqual(new Set([1, 2]));
	});

	test("the disc of Phaistos goes around whoever threw it before the hand catches it", () => {
		let foes = still(-28);
		expect(reached(thrower(foes)).size).toBe(0);
		expect(reached(thrower(foes, "phaistos")).size).toBe(1);
	});
});
