/**
 * How each species fights, played through the game's steps: the guard's shield from every side, the
 * bats' swoops, archers, pillars that hide nobody, and what depth adds to all of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { goDown, startGame } from "../../test/game";

import type { Game } from "./engine";
import type { Controls, Facing, Foe, FoeSpecies, GameEvent, Vector } from "./types";

import { COMBO, DEPTH, FIXED_STEP, FOE_SHIELD, FOES, PARRY, SHIELD_BEARER, SPIN } from "./balance";
import { NO_CONTROLS } from "./engine";
import { createFloor, createFoe } from "./floor";
import { isGuarding } from "./foes";

/** An arena with a character in the middle and the given foes, awake. */
function arena(foes: Foe[], at: Vector = { x: 160, y: 120 }, seed = 3): Game {
	let game = startGame(seed);
	goDown(game);
	game.room.foes = foes;
	Object.assign(game.hero, at);
	for (let foe of foes) foe.action = { kind: "hunt", time: 0 };
	game.takeEvents();
	return game;
}

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents().map((event) => event.kind);
}

/** Presses attack until something happens or the time runs out, and answers everything that did. */
function strike(game: Game, seconds: number): GameEvent["kind"][] {
	let happened: GameEvent["kind"][] = [];
	for (let time = 0; time < seconds; time += 0.1) {
		happened.push(...hold(game, { right: true }, 0.05), ...hold(game, {}, 0.05));
	}
	return happened;
}

/** A guard that faces a side, held back from attacking so only its shield answers. */
function createGuard(facing: Facing, at: Vector = { x: 160, y: 98 }): Foe {
	return { ...createFoe(1, "guard", at), facing };
}

describe("a guard", () => {
	test("stops a hit from the front for stamina and some of its shield", () => {
		let guard = createGuard("down");
		let game = arena([guard]);
		game.hero.facing = "up";
		let events = hold(game, { right: true }, 0.12);

		expect(events).toContain("blocked");
		expect(guard).toMatchObject({ life: 1, armor: { condition: 1 } });
		expect(guard.stamina).toBeLessThan(100);
	});

	test.each(["left", "right", "up"] as const)(
		"facing %s, it covers nothing from below",
		(facing) => {
			let game = arena([createGuard(facing)]);
			game.hero.facing = "up";
			let events = strike(game, 0.9);

			expect(events).not.toContain("blocked");
			expect(events).toContain("fell");
		},
	);

	test("a full turn from its side gets past the shield, a little off the line too", () => {
		for (let off of [-3, 0, 3]) {
			let guard = createGuard("down", { x: 160, y: 120 });
			let game = arena([guard], { x: 138, y: 120 + off });
			game.hero.action = {
				kind: "charge",
				time: SPIN.hold,
				hand: "right",
				weapon: "long-sword",
				isHeavy: false,
			};
			hold(game, {}, 0.05);

			expect(game.room.foes).toEqual([]);
		}
	});

	test("covers its front whichever way the sword is swung", () => {
		let guard = createGuard("down");
		let game = arena([guard], { x: 150, y: 114 });
		game.hero.facing = "right";

		expect(hold(game, { right: true }, 0.12)).toContain("blocked");
	});

	test("takes a moment to turn, and goes on facing the same way until then", () => {
		let guard = createGuard("down");
		guard.stamina = 0;
		let game = arena([guard], { x: 200, y: 98 });
		hold(game, {}, SHIELD_BEARER.turn - 0.1);
		expect(guard.facing).toBe("down");
		hold(game, {}, 0.2);
		expect(guard.facing).toBe("right");
	});

	test("keeps its side open when the character walks around it during its signal", () => {
		let guard = createGuard("down");
		let game = arena([guard]);
		guard.action = { kind: "windup", time: 0, aim: { x: 0, y: 1 } };
		Object.assign(game.hero, { x: 184, y: 98 });
		hold(game, {}, 0.2);

		expect(guard.action.kind).toBe("windup");
		expect(guard.facing).toBe("down");
	});

	test("tires when a combo lands on its shield, and falls while it is open", () => {
		let guard = createGuard("down");
		guard.stamina = 25;
		let game = arena([guard]);
		game.hero.facing = "up";
		let events = strike(game, 1.6);

		expect(events).toContain("blocked");
		expect(events).toContain("broken");
		expect(events).not.toContain("shattered");
		expect(events).toContain("fell");
	});

	test("stays open as long after a broken shield, however soon it is struck again", () => {
		let guard = createFoe(1, "guard", { x: 160, y: 98 }, { strong: true, floor: 10 });
		guard.stamina = 5;
		let game = arena([guard]);
		game.strikeFoe(guard, { power: 1, direction: { x: 0, y: -1 } });
		expect(guard.action).toMatchObject({ kind: "stagger", length: SHIELD_BEARER.broken });
		game.strikeFoe(guard, { power: 1, direction: { x: 0, y: -1 } });
		hold(game, {}, SHIELD_BEARER.broken - 0.1);
		expect(isGuarding(guard)).toBe(false);
		hold(game, {}, 0.2);
		expect(guard.action.kind).not.toBe("stagger");
	});

	test.each([
		{ kind: "windup", time: 0, aim: { x: 0, y: 1 } },
		{ kind: "charge", time: 0, aim: { x: 0, y: 1 }, struck: true },
		{ kind: "rest", time: 0, length: 9 },
		{ kind: "idle", time: 0 },
	] as const satisfies Foe["action"][])("keeps its front covered in $kind", (action) => {
		let guard = createGuard("down");
		let game = arena([guard]);
		game.hero.facing = "up";
		guard.action = { ...action };
		let events = hold(game, { right: true }, 0.12);

		expect(events).toContain("blocked");
		expect(guard).toMatchObject({ life: 1, armor: { condition: 1 } });
		expect(guard.action.kind).not.toBe("stagger");
		expect(guard.action.kind).not.toBe("idle");
	});

	test("its own attack, returned by a well-timed block, gets past its shield", () => {
		let guard = createGuard("down");
		let game = arena([guard]);
		game.hero.facing = "up";
		guard.action = { kind: "charge", time: 0, aim: { x: 0, y: 1 }, struck: false };
		let events = hold(game, { left: true }, 0.15);

		expect(events).toContain("parried");
		expect(events).not.toContain("blocked");
		expect(guard).toMatchObject({ shield: 1, action: { kind: "stagger", length: PARRY.stun } });
	});

	test("turns to look at whoever it notices, unless they strike it first", () => {
		let noticed = createFoe(1, "guard", { x: 160, y: 120 });
		let game = arena([noticed], { x: 182, y: 120 });
		noticed.action = { kind: "idle", time: 0 };
		hold(game, {}, 0.02);
		expect(noticed.facing).toBe("right");

		let struck = createFoe(1, "guard", { x: 160, y: 120 }, { strong: true });
		game = arena([struck], { x: 160, y: 98 });
		struck.action = { kind: "idle", time: 0 };
		game.strikeFoe(struck, { power: 1, direction: { x: 0, y: 1 } });
		expect(struck).toMatchObject({ facing: "down", life: 1 });
	});
});

describe("a guard's shield", () => {
	/** Strikes a guard that never tires or attacks from its front, until its shield breaks. */
	function breakShield(guard: Foe): { game: Game; blows: number } {
		let game = arena([guard]);
		let blows = 0;
		while (guard.shield! > 0 && blows < 30) {
			guard.stamina = 100;
			guard.action = { kind: "rest", time: 0, length: 9 };
			Object.assign(game.hero, { x: 160, y: 120, facing: "up", stamina: 100 });
			hold(game, { right: true }, 0.1);
			hold(game, {}, 0.4);
			blows++;
		}
		return { game, blows };
	}

	test("is only carried by guards", () => {
		let shields = (["skeleton", "archer", "bat", "guard"] as const).map(
			(species) => createFoe(1, species, { x: 0, y: 0 }).shield,
		);

		expect(shields).toEqual([null, null, null, 1]);
	});

	test("wears with every hit it stops, more with a charged one", () => {
		let light = createGuard("down");
		let game = arena([light]);
		game.hero.facing = "up";
		hold(game, { right: true }, 0.12);
		expect(light.shield).toBeCloseTo(1 - FOE_SHIELD.wear);

		let heavy = createGuard("down");
		game = arena([heavy]);
		game.hero.facing = "up";
		game.hero.action = {
			kind: "charge",
			time: SPIN.hold,
			hand: "right",
			weapon: "long-sword",
			isHeavy: false,
		};
		hold(game, {}, 0.05);
		expect(heavy.shield).toBeCloseTo(1 - SPIN.power * FOE_SHIELD.wear);
	});

	test("breaks on the fourth light hit, which wounds nobody and leaves the guard open", () => {
		let guard = createGuard("down");
		let game = arena([guard]);
		for (let hits = 0; hits < 3; hits++) {
			game.hero.combo = { hits, time: 1 };
			game.strikeFoe(guard, { power: 1 + hits * COMBO.bonus, direction: { x: 0, y: -1 } });
		}
		expect(guard.shield).toBeGreaterThan(0);
		game.takeEvents();
		game.strikeFoe(guard, { power: 1 + 3 * COMBO.bonus, direction: { x: 0, y: -1 } });

		expect(game.takeEvents().map((event) => event.kind)).toEqual(["shattered"]);
		expect(guard).toMatchObject({ shield: 0, life: 1, armor: { condition: 1 } });
		expect(guard.action).toMatchObject({ kind: "stagger", length: SHIELD_BEARER.broken });
	});

	test("once broken by the sword, hits from the front wound", () => {
		let guard = createGuard("down");
		let { game, blows } = breakShield(guard);
		expect(blows).toBe(4);
		expect(game.takeEvents()).toEqual([]);
		hold(game, {}, SHIELD_BEARER.broken);
		expect(guard).toMatchObject({ shield: 0, life: 1 });

		Object.assign(game.hero, { x: guard.x, y: guard.y + 22, facing: "up", stamina: 100 });
		guard.action = { kind: "rest", time: 0, length: 9 };
		guard.facing = "down";
		let events = strike(game, 1);
		expect(events).not.toContain("blocked");
		expect(events).toContain("fell");
	});

	test("lasts a little longer on deep, strong and rare guards, and never twice as long", () => {
		let lasts = (options: Parameters<typeof createFoe>[3]) =>
			FOE_SHIELD.wear / createFoe(1, "guard", { x: 0, y: 0 }, options).shieldWear;

		expect(lasts({})).toBe(1);
		for (let options of [{ floor: 8 }, { strong: true }, { rare: true }]) {
			expect(lasts(options)).toBeGreaterThan(1);
		}
		expect(lasts({ floor: 99, strong: true, rare: true })).toBe(FOE_SHIELD.most);
		let toughest = createFoe(
			1,
			"guard",
			{ x: 160, y: 98 },
			{ floor: 15, strong: true, rare: true },
		);
		expect(breakShield(toughest).blows).toBeLessThanOrEqual(8);
	});

	test("no longer slows its turns once it is gone", () => {
		let guard = createGuard("down");
		Object.assign(guard, { shield: 0, stamina: 0 });
		let game = arena([guard], { x: 200, y: 98 });
		hold(game, {}, 0.02);

		expect(guard.facing).toBe("right");
	});

	test("is whole again when the guard returns on the next visit", () => {
		let floor = createFloor(3, { floor: 6 });
		let shields = floor.flatMap((room) => room.foes).filter((foe) => foe.species === "guard");

		expect(shields.length).toBeGreaterThan(0);
		expect(shields.every((foe) => foe.shield === 1)).toBe(true);
	});
});

describe("bats", () => {
	test("fall to any hit, and wound through numbers", () => {
		let bat = createFoe(1, "bat", { x: 178, y: 120 });
		let game = arena([bat]);
		game.hero.facing = "right";
		expect(hold(game, { right: true }, 0.12)).toContain("fell");

		let spots = [60, 100, 220, 260];
		let hits = [1, 4].map((count) => {
			let swarm = arena(
				spots.slice(0, count).map((x, id) => createFoe(id + 1, "bat", { x, y: 84 })),
			);
			return hold(swarm, {}, 6).filter((kind) => kind === "stopped" || kind === "wounded").length;
		});
		expect(hits[0]).toBeGreaterThan(0);
		expect(hits[1]).toBeGreaterThan(hits[0]!);
	});

	test("no more than two prepare a swoop at once", () => {
		let game = arena([60, 100, 220, 260].map((x, id) => createFoe(id + 1, "bat", { x, y: 84 })));
		let most = 0;
		for (let i = 0; i < 360; i++) {
			game.step(NO_CONTROLS);
			let ready = game.room.foes.filter((foe) => foe.action.kind === "windup");
			most = Math.max(most, ready.length);
		}

		expect(most).toBe(2);
	});
});

test.each(["skeleton", "archer", "bat", "guard"] as const satisfies FoeSpecies[])(
	"a %s gets around the pillars to attack whoever stands behind them",
	(species) => {
		for (let seed = 1; seed <= 12; seed++) {
			for (let room of createFloor(seed, { floor: 2 }).slice(1)) {
				let pillar = room.tiles.flatMap((row, y) =>
					row.split("").flatMap((tile, x) => (tile === "o" ? [{ x: x * 16, y: y * 16 }] : [])),
				)[0];
				if (pillar === undefined) continue;
				let foe = createFoe(1, species, { x: pillar.x + 48, y: pillar.y + 14 });
				let game = arena([]);
				room.foes = [foe];
				game.rooms = [room];
				Object.assign(game.hero, { x: pillar.x - 10, y: pillar.y + 14 });
				game.alert();
				let steps = 0;
				while (foe.action.kind !== "windup" && steps < 480) {
					game.step(NO_CONTROLS);
					steps++;
				}

				expect(foe.action.kind, `seed ${seed}, room ${room.id}`).toBe("windup");
			}
		}
	},
);

test("no arrow stays in the air once the character falls", () => {
	let game = arena([createFoe(1, "archer", { x: 260, y: 120 })]);
	game.hero.wounds = 2;
	game.progress.gear.body = null;
	let arrow = { velocity: { x: -100, y: 0 }, power: 1, returned: false };
	game.arrows = [
		{ x: 162, y: 116, ...arrow },
		{ x: 240, y: 116, ...arrow },
	];
	hold(game, {}, 0.05);

	expect(game.hero.action.kind).toBe("fallen");
	expect(game.arrows).toEqual([]);
});

test("the charged turn announces that it is ready once", () => {
	let game = arena([]);
	let events = hold(game, { right: true }, 1.5);

	expect(events.filter((kind) => kind === "charged")).toHaveLength(1);
});

test("depth makes foes hit harder and resist more", () => {
	let near = createFoe(1, "guard", { x: 0, y: 0 });
	let deep = createFoe(1, "guard", { x: 0, y: 0 }, { floor: 11 });

	expect(near).toMatchObject({ might: 1, armor: { protection: FOES.guard.protection } });
	expect(deep.might).toBeCloseTo(1 + 10 * DEPTH.power);
	expect(deep.armor.protection).toBeCloseTo(FOES.guard.protection * (1 + 10 * DEPTH.protection));
});
