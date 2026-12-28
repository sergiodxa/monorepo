/**
 * The sling: quick stones from a tap, a heavy one that stuns from a whirl held to the end, a hand left
 * free for a shield, and what its stones share with the arrows of a bow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Controls, Foe } from "../types";

import { arena, CENTER, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { plainShield } from "../gear";

import { aimedShot } from "./bow";
import { SHOTS } from "./moves";

let { full, least } = SHOTS.sling.chain[0]!.time;

/** A character with a sling and a shield, in an empty room with the given foes. */
function slinger(foes: Foe[] = []): Game {
	return arena({ right: weapon("sling"), left: plainShield("shield", "wood") }, foes);
}

/** Whirls for some seconds and lets go, answering the stone. */
function shoot(game: Game, seconds: number, controls: Partial<Controls> = {}) {
	hold(game, { right: true, ...controls }, seconds);
	hold(game, controls, least);
	return game.arrows.at(-1)!;
}

/** Seconds a foe stays open for, from its last blow. */
function openFor({ action }: Foe): number {
	return action.kind === "stagger" ? action.length : 0;
}

describe("a stone", () => {
	test("flies as soon as the shortest whirl ends, and is weaker and shorter of range than an arrow", () => {
		let bow = SHOTS.bow.chain[0]!;
		let stone = shoot(slinger(), 0.02);

		expect(stone.power).toBeLessThan(bow.power.full);
		expect(SHOTS.sling.chain[0]!.range).toBeLessThan(bow.range);
		expect(least).toBeLessThan(bow.time.full);
	});

	test("is quick until the whirl is whole, and heavy from then on", () => {
		let [tap, late, whole] = [0.02, full - 0.1, full + 0.1].map(
			(seconds) => shoot(slinger(), seconds).power,
		);

		expect(late).toBe(tap);
		expect(whole).toBeGreaterThan(tap! * 2);
	});

	test("stuns only when it is heavy", () => {
		let left = [0.02, full + 0.1].map((seconds) => {
			let foe = sturdy(dummy(1, 50));
			foe.action = { kind: "rest", time: 0, length: 99 };
			let game = slinger([foe]);
			shoot(game, seconds);
			hold(game, {}, 0.2);
			return openFor(foe);
		});

		expect(left[1]).toBeGreaterThan(left[0]!);
		expect(left[1]).toBeGreaterThanOrEqual(SHOTS.sling.chain[0]!.charged!.stun!);
	});

	test("wounds one foe and stops, and a wall stops it too", () => {
		let foes = [sturdy(dummy(1, 40)), sturdy(dummy(2, 60))];
		let game = slinger(foes);
		shoot(game, 0.02);
		hold(game, {}, 0.6);

		expect(game.hero.combo.hits).toBe(1);
		expect(game.arrows).toEqual([]);
	});
});

describe("the whirl", () => {
	test("is heard at every turn while it is held, and tells when the stone is ready", () => {
		let game = slinger();
		let events = hold(game, { right: true }, full + 0.02);

		expect(events.filter((kind) => kind === "whirled")).toHaveLength(3);
		expect(events).toContain("charged");
	});

	test("aims as a bow does, and is put away without throwing", () => {
		let game = slinger();
		hold(game, { right: true, aim: { x: 0, y: -1 } }, 0.4);
		expect(aimedShot(game)!.direction.y).toBeLessThan(0);
		hold(game, { right: true, cancel: true }, 0.1);
		hold(game, { cancel: true }, 0.3);

		expect(game.arrows).toEqual([]);
		expect(game.hero).toMatchObject({ x: CENTER.x, y: CENTER.y });
	});

	test("after the third stone, the flash gives a heavy one with no whirl", () => {
		let game = slinger();
		for (let one = 0; one < 2; one++) press(game, "right", 0.45);
		press(game, "right", least);
		for (let step = 0; step < 60 && !game.hero.link; step++) hold(game, {}, 1 / 60);
		expect(game.hero.link?.hand).toBe("right");
		let heavy = shoot(game, 0.02);

		expect(heavy.shot?.isFull).toBe(true);
	});

	test("is thrown from the left hand too", () => {
		let game = arena({ right: weapon("dagger"), left: weapon("sling", "left") });
		press(game, "left", least);

		expect(game.arrows[0]!.shot).toMatchObject({ hand: "left", weapon: "sling" });
	});
});

test("the shield in the other hand still guards", () => {
	let game = slinger();
	hold(game, { left: true }, 0.5);

	expect(game.hero.guard).not.toBeNull();
});

test("counts as a shot for the skills and the deeds of a bow, and never as a blow", () => {
	let foe = sturdy(dummy(1, 50));
	let game = slinger([foe]);
	shoot(game, full + 0.1);
	hold(game, {}, 0.3);

	let { deeds } = game.progress.growth.record;
	expect(deeds.bow).toBeGreaterThan(0);
	expect(deeds.melee).toBe(0);
});
