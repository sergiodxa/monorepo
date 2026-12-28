/**
 * The bow: arrows that gain power while they are drawn, where they go with the stick and without it,
 * and the third in a row, which goes through several foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Controls, EffectId, Foe } from "../types";
import type { RoomWorld } from "../world/types";

import { arena, CENTER, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { TAP } from "../magic/balance";

import { aimedShot } from "./bow";
import { SHOTS } from "./moves";

/** An archer in an empty room, with the given foes. */
function archer(foes: Foe[] = []): Game {
	return arena({ right: weapon("bow") }, foes);
}

/** Draws for some seconds and lets go, answering the arrow. */
function shoot(game: Game, seconds: number, controls: Partial<Controls> = {}) {
	hold(game, { right: true, ...controls }, seconds);
	hold(game, { ...controls, right: false }, 0.02);
	return game.arrows.at(-1)!;
}

describe("drawing", () => {
	test("gives the arrow more power and speed the longer it lasts, up to a limit", () => {
		let [tap, half, full, longer] = [0.02, 0.35, 0.7, 2].map((time) => {
			let game = archer();
			hold(game, { right: true }, time);
			hold(game, {}, 0.2);
			let { power, velocity } = game.arrows[0]!;
			return { power, speed: velocity.x };
		});

		expect(half!.power).toBeGreaterThan(tap!.power);
		expect(full!.power).toBeGreaterThan(half!.power);
		expect(full!.speed).toBeGreaterThan(tap!.speed);
		expect(longer).toEqual(full);
	});

	test("L1 draws a slower and stronger arrow", () => {
		let quick = shoot(archer(), 2);
		let game = archer();
		hold(game, { left: true }, 2);
		hold(game, {}, 0.02);

		expect(game.arrows[0]!.power).toBeGreaterThan(quick.power);
		expect(SHOTS.bow.heavy[0]!.time.full).toBeGreaterThan(SHOTS.bow.chain[0]!.time.full);
	});

	test("a dodge lets go of the string without shooting", () => {
		let game = archer();
		hold(game, { right: true }, 0.4);
		hold(game, { right: true, dodge: true }, 0.05);
		hold(game, {}, 0.5);

		expect(game.arrows).toEqual([]);
	});

	test("the character walks while the right stick aims, slower than usual", () => {
		let [walker, drawer] = [archer(), archer()];
		let aim = { x: 1, y: 0 };
		hold(walker, { move: { x: 0, y: 1 } }, 0.4);
		hold(drawer, { move: { x: 0, y: 1 }, right: true, aim }, 0.4);

		expect(drawer.hero.y).toBeGreaterThan(CENTER.y);
		expect(drawer.hero.y).toBeLessThan(walker.hero.y);
	});
});

describe("aiming", () => {
	test("the right stick points the arrow and turns the character, without moving them", () => {
		let game = archer();
		let { velocity } = shoot(game, 0.6, { aim: { x: 0, y: -1 } });

		expect(velocity.y).toBeLessThan(0);
		expect(Math.abs(velocity.x)).toBeLessThan(0.001);
		expect(game.hero).toMatchObject({ ...CENTER, facing: "up" });
	});

	test("what moves the character aims once the bow is held, and they stay in place", () => {
		let game = archer();
		let half = Math.SQRT1_2;
		hold(game, { right: true }, TAP + 0.05);
		hold(game, { right: true, move: { x: half, y: half } }, 0.3);
		hold(game, { right: true }, 0.6);

		expect(game.hero).toMatchObject({ x: CENTER.x, y: CENTER.y });
		expect(game.hero.held).toBeGreaterThan(0);
		expect(aimedShot(game)!.direction.x).toBeCloseTo(half);
		hold(game, {}, 0.05);
		let { velocity } = game.arrows[0]!;
		expect(velocity.x).toBeCloseTo(velocity.y);
		expect(velocity.x).toBeGreaterThan(0);
	});

	test("turning while the draw is full keeps what standing still gives", () => {
		let game = archer();
		hold(game, { right: true }, 1.5);
		let before = game.hero.held;
		hold(game, { right: true, move: { x: 0, y: 1 } }, 0.3);

		expect(before).toBeGreaterThan(0);
		expect(game.hero.held).toBeGreaterThan(before);
	});

	test("a finger back on the button puts the arrow away, and the chain stays where it was", () => {
		let game = archer();
		hold(game, { right: true, aim: { x: 0, y: -1 } }, 0.4);
		hold(game, { right: true, cancel: true }, 0.1);
		expect(aimedShot(game)).toBeNull();
		hold(game, { cancel: true }, 0.02);
		hold(game, {}, 0.3);

		expect(game.arrows).toEqual([]);
		expect(game.hero.action.kind).toBe("free");
		expect(game.hero.chain.right).toBe(0);
	});

	test("a screen that opens puts the arrow away, unless the button is still held after it", () => {
		let game = archer();
		hold(game, { right: true }, 0.6);
		game.aim.bow.drop();
		hold(game, { right: true }, 0.1);
		hold(game, {}, 0.02);
		expect(game.arrows).toHaveLength(1);

		let away = archer();
		hold(away, { right: true }, 0.6);
		away.aim.bow.drop();
		hold(away, {}, 0.3);
		expect(away.arrows).toEqual([]);
	});

	test("a new draw starts ahead, wherever the last one pointed", () => {
		let game = archer();
		hold(game, { right: true, move: { x: 0, y: -1 } }, 0.5);
		hold(game, { right: true, dodge: true, move: { x: 1, y: 0 } }, 0.05);
		hold(game, {}, 0.6);
		hold(game, { right: true }, 0.3);

		expect(aimedShot(game)!.direction).toEqual({ x: 1, y: 0 });
	});

	test("without the stick it goes ahead, bent toward a foe close to that line", () => {
		let ahead = shoot(archer(), 0.6).velocity;
		let bent = shoot(archer([sturdy(dummy(1, 90, 25))]), 0.6).velocity;

		expect(ahead.y).toBeCloseTo(0);
		expect(bent.y).toBeGreaterThan(20);
	});

	test("a foe to the side is left alone", () => {
		let { velocity } = shoot(archer([sturdy(dummy(1, 10, 60))]), 0.6);

		expect(velocity.y).toBeCloseTo(0);
	});
});

/** An archer whose bow has one property, in a room with the given foes. */
function archerWith(effect: EffectId, amount: number, foes: Foe[]): Game {
	return arena({ right: { ...weapon("bow"), properties: [{ effect, amount }] } }, foes);
}

describe("the properties of a bow", () => {
	test("multiply adds weaker arrows to the sides, for the price of one", () => {
		let [plain, game] = [archer(), archerWith("multiply", 2, [])];
		shoot(plain, 0.6);
		shoot(game, 0.6);
		let [middle, left, right] = game.arrows;

		expect(game.arrows).toHaveLength(3);
		expect(middle!.power).toBe(plain.arrows[0]!.power);
		expect(left!.power).toBeLessThan(middle!.power);
		expect(left!.velocity.y).toBeCloseTo(-right!.velocity.y);
		expect(game.hero.stamina).toBeCloseTo(plain.hero.stamina);
	});

	test("bounce sends the arrow to as many more foes as it says", () => {
		let hits = (amount: number) => {
			let foes = [dummy(1, 60), dummy(2, 60, 50), dummy(3, 110, 50)].map(sturdy);
			let game = archerWith("bounce", amount, foes);
			shoot(game, 0.6);
			hold(game, {}, 1);
			return game.hero.combo.hits;
		};

		expect([0, 1, 2].map(hits)).toEqual([1, 2, 3]);
	});

	test("chase bends the arrow to a foe a plain one passes by", () => {
		let hits = (amount: number) => {
			let game = archerWith("chase", amount, []);
			shoot(game, 0.6);
			game.room.foes = [sturdy(dummy(1, 100, 35))];
			hold(game, {}, 1);
			return game.hero.combo.hits;
		};

		expect([0, 2].map(hits)).toEqual([0, 1]);
	});

	test("what lasts stays on the foe the arrow hits", () => {
		let game = archerWith("poison", 4, [sturdy(dummy(1, 60))]);
		shoot(game, 0.6);
		hold(game, {}, 0.5);

		expect(game.room.foes[0]!.poisoned).toBeGreaterThan(0);
	});
});

describe("arrows", () => {
	test("fell a skeleton from across the room", () => {
		let game = archer([dummy(1, 100)]);
		let shots = 0;
		for (; shots < 9 && game.room.foes.length > 0; shots++) {
			shoot(game, 0.55);
			hold(game, {}, 0.7);
		}

		expect(game.room.foes).toEqual([]);
		expect(shots).toBeLessThanOrEqual(3);
	});

	test("the third in a row goes through several foes, and the first stops in one", () => {
		let struck = (step: number) => {
			let foes = [50, 80, 110].map((x, id) => sturdy(dummy(id, x)));
			let game = archer(foes);
			game.hero.chain = { right: step, left: 0, time: 9 };
			shoot(game, 0.6);
			hold(game, {}, 0.8);
			return game.hero.combo.hits;
		};

		expect(struck(0)).toBe(1);
		expect(struck(2)).toBe(3);
	});

	test("chain while the string is drawn, so three full draws end in the piercing one", () => {
		let game = archer();
		let through: (number | undefined)[] = [];
		for (let i = 0; i < 4; i++) {
			game.hero.stamina = 100;
			through.push(shoot(game, 0.6).shot?.through);
			hold(game, {}, 0.25);
		}

		expect(through).toEqual([0, 0, SHOTS.bow.chain[2]!.through, 0]);
	});

	test("pass by the character who shot them, and end at a wall", () => {
		let game = archer();
		shoot(game, 0.6);
		hold(game, {}, 2);

		expect(game.arrows).toEqual([]);
		expect(game.hero.wounds).toBe(0);
	});

	test.each(["w", "l"])("fly over a pool of %s that nobody can cross", (ground) => {
		let game = archer([sturdy(dummy(1, 90))]);
		let column = Math.floor(CENTER.x / 16) + 3;
		let rows = game.room.tiles.map(
			(row) => ".".repeat(column) + ground + ".".repeat(row.length - column - 1),
		);
		game.room.world = {
			kind: "combat",
			rules: [],
			ground: rows,
			slits: [],
		} as unknown as RoomWorld;
		shoot(game, 0.6);
		hold(game, {}, 1);

		expect(game.hero.combo.hits).toBe(1);
	});

	test("without stamina the bow stays down", () => {
		let game = archer();
		game.hero.stamina = 2;
		game.hero.breath = 9;

		expect(press(game, "right", 0.1)).toEqual(["tired"]);
	});
});
