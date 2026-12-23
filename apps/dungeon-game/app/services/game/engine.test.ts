/**
 * The game played through its buttons alone: moving, the sword's chain, stamina, the shield and the
 * roll, a fall and what it costs, and a scripted player that fights through whole rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { goDown, goHome, startGame } from "../../test/game";

import type { Game } from "./engine";
import type { Controls, Foe, GameEvent } from "./types";

import { FIXED_STEP, STAMINA_COST } from "./balance";
import { directionTo } from "./combat";
import { newProgress, NO_CONTROLS } from "./engine";
import { createFoe } from "./floor";
import { noAttributes } from "./progress";

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents().map((event) => event.kind);
}

/** Presses a button and lets go of it. */
function press(game: Game, button: "attack" | "dodge" | "item", after = 0): GameEvent["kind"][] {
	return [...hold(game, { [button]: true }, 0.03), ...hold(game, {}, after + FIXED_STEP)];
}

/** Takes the stairs down and leaves the character in an empty room, with the given foes. */
function descend(foes: Foe[] = [], seed = 3): Game {
	let game = startGame(seed);
	goDown(game);
	game.room.foes = foes;
	Object.assign(game.hero, { x: 160, y: 120 });
	game.takeEvents();
	return game;
}

describe("moving", () => {
	test("walks, turns and stops at the walls", () => {
		let game = startGame(1);
		game.hero.y = 132;
		hold(game, { move: { x: -1, y: 0 } }, 3);

		expect(game.hero.facing).toBe("left");
		expect(game.hero.x).toBeGreaterThan(84);
		expect(game.hero.x).toBeLessThan(88);
	});

	test("running is faster and spends stamina", () => {
		let walker = descend();
		let runner = descend();
		hold(walker, { move: { x: 1, y: 0 } }, 0.5);
		hold(runner, { move: { x: 1, y: 0 }, run: true }, 0.5);

		expect(runner.hero.x).toBeGreaterThan(walker.hero.x + 10);
		expect(runner.hero.stamina).toBeLessThan(walker.hero.stamina);
	});

	test("a door leads to the next room and back", () => {
		let game = descend();
		let [side] = Object.keys(game.room.doors) as ["up" | "left" | "right"];
		let spots = { up: [160, 60], left: [24, 126], right: [296, 126] } as const;
		let ways = { up: [0, -1], left: [-1, 0], right: [1, 0] } as const;
		let [x, y] = spots[side];
		Object.assign(game.hero, { x, y });
		let entrance = game.room;
		hold(game, { move: { x: ways[side][0], y: ways[side][1] } }, 1.2);

		expect(game.room.id).toBe(entrance.doors[side]);
		game.room.foes = [];
		hold(game, { move: { x: -ways[side][0], y: -ways[side][1] } }, 2.2);
		expect(game.room).toBe(entrance);
	});
});

describe("the sword", () => {
	test("a whole chain fells a skeleton whose armor stops the first hits", () => {
		let foe = createFoe(1, "skeleton", { x: 178, y: 120 });
		foe.action = { kind: "rest", time: 0, length: 9 };
		let game = descend([foe]);
		game.hero.facing = "right";

		expect(press(game, "attack", 0.15)).toContain("stopped");
		expect(press(game, "attack", 0.15)).toContain("stopped");
		expect(press(game, "attack", 1)).toContain("fell");
		expect(game.carried).toBe(1);
		expect(game.progress.pending.strength).toBeGreaterThan(0);
	});

	test("a hit from behind on a foe that has not noticed ignores its armor", () => {
		let foe = createFoe(1, "skeleton", { x: 160, y: 90 });
		foe.facing = "up";
		let game = descend([foe]);
		Object.assign(game.hero, { x: 160, y: 113, facing: "up" });
		foe.action = { kind: "idle", time: 0 };
		game.strikeFoe(foe, { power: 0.5, direction: { x: 0, y: -1 } });

		expect(game.room.foes).toEqual([]);
	});

	test("holding the button charges a turn that hits all around", () => {
		let left = createFoe(1, "skeleton", { x: 138, y: 120 });
		let right = createFoe(2, "skeleton", { x: 182, y: 120 });
		for (let foe of [left, right]) foe.action = { kind: "rest", time: 0, length: 9 };
		let game = descend([left, right]);
		game.hero.facing = "up";
		hold(game, { attack: true }, 1);
		let events = hold(game, {}, 0.5);

		expect(events).toContain("spin");
		expect(game.room.foes).toEqual([]);
	});

	test("without stamina it does not swing", () => {
		let game = descend();
		game.hero.stamina = STAMINA_COST.swing - 5;
		game.hero.breath = 9;

		expect(press(game, "attack", 0.1)).toEqual(["tired"]);
	});
});

describe("defending", () => {
	test("rolling through an attack trains agility once", () => {
		let game = descend();
		press(game, "dodge");
		let hit = { power: 9, direction: { x: 1, y: 0 } };

		expect(game.strikeHero(hit)).toBe("dodged");
		expect(game.strikeHero(hit)).toBe("dodged");
		expect(game.progress.pending.agility).toBe(10);
		expect(game.hero.wounds).toBe(0);
	});

	test("backing away with the shield up keeps facing the foe", () => {
		let game = descend();
		game.hero.facing = "up";
		hold(game, { block: true, move: { x: 0, y: 1 } }, 0.4);

		expect(game.hero.facing).toBe("up");
		expect(game.hero.y).toBeGreaterThan(125);
	});

	test("a wound leaves a moment safe, and a potion treats it", () => {
		let game = descend();
		let hit = { power: 9, direction: { x: 1, y: 0 } };

		expect(game.strikeHero(hit)).toBe("wounded");
		expect(game.strikeHero(hit)).toBe("missed");
		hold(game, {}, 0.5);
		press(game, "item", 1.6);
		expect(game.hero.wounds).toBe(0);
		expect(game.hero.potions).toBe(1);
	});
});

describe("falling", () => {
	/** Wounds the character until they fall, with crystals in the bag. */
	function fall(): Game {
		let game = descend();
		game.carried = 20;
		game.progress.pending = { ...noAttributes(), strength: 50 };
		for (let i = 0; i < 3; i++) {
			game.hero.safe = 0;
			game.strikeHero({ power: 9, direction: { x: 1, y: 0 } });
		}
		return game;
	}

	test("wakes up at home without the bag or the pending experience", () => {
		let game = fall();
		expect(hold(game, {}, 2.5)).toContain("rescued");

		expect(game.place).toBe("home");
		expect(game.progress).toMatchObject({ day: 2, crystals: 0, pending: noAttributes() });
		expect(game.hero.wounds).toBe(0);
	});

	test("the bag waits on the floor and loses crystals each day", () => {
		let game = fall();
		hold(game, {}, 2.5);
		expect(game.progress.bags).toMatchObject([{ crystals: 12 }]);

		goDown(game);
		Object.assign(game.hero, { x: 160, y: 118 });
		press(game, "dodge");
		expect(game.carried).toBe(12);
		expect(game.progress.bags).toEqual([]);
	});
});

test("a bag with a single crystal is still there the next day", () => {
	let game = descend();
	game.carried = 1;
	for (let i = 0; i < 3; i++) {
		game.hero.safe = 0;
		game.strikeHero({ power: 9, direction: { x: 1, y: 0 } });
	}
	hold(game, {}, 2.5);

	expect(game.progress.bags).toMatchObject([{ crystals: 1 }]);
});

describe("home", () => {
	test("the statue applies experience and the stairs up keep the crystals", () => {
		let game = descend();
		game.carried = 11;
		game.progress.pending.strength = 120;
		Object.assign(game.hero, { x: 60, y: 84 });
		press(game, "dodge");
		goHome(game);
		expect(game.progress.crystals).toBe(11);

		Object.assign(game.hero, { x: 160, y: 108 });
		press(game, "dodge");
		expect(game.progress.attributes.strength).toBe(120);
		expect(game.effects.power).toBeGreaterThan(1);
	});

	test("sleeping treats wounds and mends the armor", () => {
		let game = startGame(1);
		game.hero.wounds = 2;
		game.progress.belt.potions = 0;
		game.progress.gear.armor!.condition = 0.1;
		press(game, "dodge");

		expect(game.hero).toMatchObject({ wounds: 0, potions: 2, armor: { condition: 1 } });
		expect(game.progress.day).toBe(2);
	});
});

/** What a careful but simple player holds: approach, strike, and roll aside from every signal. */
function play(game: Game, time: number): Controls {
	let { hero, room } = game;
	let threat = room.foes.find(
		(foe) =>
			foe.action.kind === "charge" || (foe.action.kind === "windup" && foe.action.time > 0.42),
	);
	let target = [...room.foes].sort(
		(a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y),
	)[0];
	if (target === undefined) return NO_CONTROLS;
	let tap = Math.floor(time * 10) % 2 === 0;
	if (threat !== undefined) {
		let way = directionTo(threat, hero);
		return { ...NO_CONTROLS, move: { x: -way.y, y: way.x }, dodge: tap };
	}
	let way = directionTo(hero, target);
	let near = Math.hypot(target.x - hero.x, target.y - hero.y) < 24;
	return { ...NO_CONTROLS, move: way, attack: near && tap };
}

test("a careful player wins most fights, and one who only stands there falls", () => {
	let won = 0;
	let survivedIdle = 0;
	for (let seed = 1; seed <= 30; seed++) {
		let foes = () => [
			createFoe(1, "skeleton", { x: 80, y: 90 }),
			createFoe(2, "archer", { x: 240, y: 90 }),
		];
		let game = descend(foes(), seed);
		game.hero.x += seed - 15;
		for (let time = 0; time < 40 && game.place === "floor" && game.room.foes.length > 0;) {
			game.step(play(game, time));
			time += FIXED_STEP;
		}
		if (game.place === "floor" && game.hero.action.kind !== "fallen") won++;

		let idle = descend(foes(), seed);
		idle.alert();
		hold(idle, {}, 40);
		if (idle.place === "floor") survivedIdle++;
	}

	expect(won).toBeGreaterThanOrEqual(24);
	expect(survivedIdle).toBe(0);
});

test("the same seed and buttons give the same fight", () => {
	let run = () => {
		let game = descend([createFoe(1, "skeleton", { x: 80, y: 90 })], 5);
		for (let i = 0; i < 600; i++) game.step(play(game, i * FIXED_STEP));
		return { hero: game.hero, foes: game.room.foes, progress: game.progress };
	};

	expect(run()).toEqual(run());
	expect(newProgress().day).toBe(1);
});
