/**
 * Tests for the skeleton archer: where it shoots from, what its arrows go through and whom they leave
 * alone, and how it takes orders, all played through the steps of a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Foe, Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS, type Game } from "../engine";
import { isAwake } from "../foes/state";
import { statsAt } from "../magic/spells";
import { isInSight } from "../world/geometry";

import type { Ally } from "./state";

import { ALLY_EFFECTS, ORDERS } from "./balance";
import { ALLIES } from "./kinds/index";
import { createAlly } from "./state";

/** A fight with a risen archer. */
function withArcher(
	fighters: Parameters<typeof createFight>[0],
	{
		ally: at = { x: 160, y: 150 },
		level = 1,
		...setting
	}: Parameters<typeof createFight>[1] & { ally?: Vector; level?: number } = {},
): { game: Game; archer: Ally } {
	let game = createFight(fighters, { awake: true, ...setting });
	let archer = createAlly("archer", at, { level });
	archer.action = { kind: "free", time: 0 };
	game.allies.push(archer);
	return { game, archer };
}

/** Plays on while the foes stand where they are, answer nothing and never fall. */
function hold(game: Game, seconds: number, each: () => void = () => {}): string[] {
	let places = game.room.foes.map(({ x, y }) => ({ x, y }));
	for (let time = 0; time < seconds; time += FIXED_STEP) {
		for (let [index, foe] of game.room.foes.entries()) {
			Object.assign(foe, places[index], {
				life: 1e6,
				action: { kind: "rest", time: 0, length: 60 },
			});
		}
		game.leftAlone = 0;
		game.step(NO_CONTROLS);
		each();
	}
	return game.takeEvents().map(({ kind }) => kind);
}

/** What a foe has lost since it had all of its life in {@link hold}, or whether its armor took it. */
function isHurt(foe: Foe): boolean {
	return foe.life < 1e6 || foe.armor.condition < 1;
}

/** How far apart two figures are. */
function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

describe("shooting", () => {
	test("it reaches further than the mage, shoots more often and hits for less", () => {
		let time = ({ rest, strike, windup }: (typeof ALLIES)["mage"]) => rest + strike + windup;
		let power = (kind: "archer" | "mage") => statsAt(ALLIES[kind].spell, 1).power;
		expect(ALLIES.archer.reach).toBeGreaterThan(ALLIES.mage.reach);
		expect(time(ALLIES.archer)).toBeLessThan(time(ALLIES.mage) * 0.75);
		expect(power("archer")).toBeLessThan(power("mage") * 0.75);
	});

	test("it hurts a foe from where it stands", () => {
		let { archer, game } = withArcher([{ species: "wolf", at: { x: 160, y: 60 } }], {
			ally: { x: 160, y: 170 },
			at: { x: 60, y: 170 },
		});
		let kinds = hold(game, 2);
		expect(kinds).toContain("ally-cast");
		expect(isHurt(firstFoe(game))).toBe(true);
		expect(between(archer, { x: 160, y: 170 })).toBeLessThan(8);
	});

	test("it goes around a pillar until it sees its foe, and only then shoots", () => {
		let { archer, game } = withArcher([{ species: "wolf", at: { x: 120, y: 62 } }], {
			ally: { x: 120, y: 160 },
		});
		let foe = firstFoe(game);
		expect(isInSight(game.room, archer, foe)).toBe(false);
		let seen: boolean[] = [];
		hold(game, 4, () => {
			if (archer.action.kind === "windup" && archer.action.time === 0)
				seen.push(isInSight(game.room, archer, foe));
		});
		expect(seen.length).toBeGreaterThan(0);
		expect(seen).not.toContain(false);
		expect(isHurt(foe)).toBe(true);
	});

	test("it steps back from whoever comes near, even while it shoots at somebody else", () => {
		let { archer, game } = withArcher(
			[
				{ species: "wolf", at: { x: 160, y: 60 } },
				{ species: "wolf", at: { x: 195, y: 130 } },
			],
			{ ally: { x: 160, y: 130 }, at: { x: 60, y: 170 } },
		);
		let [far, near] = game.room.foes;
		archer.order = { foe: far!, spot: { x: 160, y: 60 }, idle: 0 };
		let before = between(archer, near!);
		hold(game, 3);
		expect(archer.target).toBe(far);
		expect(between(archer, near!)).toBeGreaterThan(before + 15);
	});

	test("its arrows pass by the character and the other allies", () => {
		let { game } = withArcher([{ species: "wolf", at: { x: 160, y: 60 } }], {
			ally: { x: 160, y: 170 },
			at: { x: 160, y: 130 },
		});
		let mage = createAlly("mage", { x: 160, y: 100 });
		game.allies.push(mage);
		hold(game, 3, () => {
			Object.assign(mage, { x: 160, y: 100, action: { kind: "rest", time: 0 } });
		});
		expect(isHurt(firstFoe(game))).toBe(true);
		expect([game.hero.wounds, mage.life]).toEqual([0, 1]);
	});
});

describe("its levels", () => {
	/** Shoots once at two foes in a line, and answers which were hit and how many arrows left. */
	function volley(level: number): { hits: boolean[]; arrows: number } {
		let { game } = withArcher(
			[
				{ species: "wolf", at: { x: 160, y: 100 } },
				{ species: "wolf", at: { x: 160, y: 60 } },
			],
			{ level, ally: { x: 160, y: 170 }, at: { x: 60, y: 170 } },
		);
		let arrows = 0;
		hold(game, 1, () => {
			arrows = Math.max(arrows, game.darts.length);
		});
		return { hits: game.room.foes.map(isHurt), arrows };
	}

	test("an arrow stops at the first foe, then goes through it, and then flies with another", () => {
		expect(volley(4)).toEqual({ hits: [true, false], arrows: 1 });
		expect(volley(5)).toEqual({ hits: [true, true], arrows: 1 });
		expect(volley(10)).toEqual({ hits: [true, true], arrows: 2 });
	});

	test("the last one stuns now and then, never one shot after another", () => {
		let stuns = (level: number) => {
			let { archer, game } = withArcher([{ species: "wolf", at: { x: 160, y: 80 } }], {
				level,
				ally: { x: 160, y: 170 },
				at: { x: 60, y: 170 },
			});
			let foe = firstFoe(game);
			let times = 0;
			for (let time = 0; time < ALLY_EFFECTS.stunEvery - 1; time += FIXED_STEP) {
				Object.assign(foe, { x: 160, y: 80, life: 1e6 });
				if (foe.action.kind !== "stagger") foe.action = { kind: "rest", time: 0, length: 60 };
				game.leftAlone = 0;
				let was = foe.action.kind;
				game.step(NO_CONTROLS);
				let { action } = foe;
				if (was !== "stagger" && action.kind === "stagger" && action.length > 0.5) times++;
			}
			expect(archer.life).toBeGreaterThan(0);
			return times;
		};
		expect(stuns(19)).toBe(0);
		expect(stuns(20)).toBe(1);
	});
});

describe("orders", () => {
	test("sent at a foe that has noticed nobody, it goes where it can shoot it", () => {
		let { archer, game } = withArcher([{ species: "frost-archer", at: { x: 40, y: 60 } }], {
			ally: { x: 280, y: 170 },
			at: { x: 280, y: 160 },
			awake: false,
		});
		let foe = firstFoe(game);
		foe.facing = "up";
		run(game, 0.5);
		expect(archer.target).toBeNull();
		archer.order = { foe, spot: { x: 40, y: 60 }, idle: 0 };
		run(game, 6, { until: () => isAwake(foe) });
		expect(isAwake(foe)).toBe(true);
		expect(between(archer, foe)).toBeGreaterThan(ALLIES.archer.shot!.keeps);
	});

	test("sent to a spot, it goes there first, holds it with a foe on top, and shoots from it", () => {
		let { archer, game } = withArcher([{ species: "wolf", at: { x: 230, y: 90 } }], {
			ally: { x: 60, y: 90 },
			at: { x: 60, y: 170 },
		});
		let spot = { x: 200, y: 90 };
		archer.order = { foe: null, spot, idle: 0 };
		let shots: number[] = [];
		hold(game, 8, () => {
			archer.life = 1;
			if (archer.action.kind === "strike") shots.push(between(archer, spot));
		});
		expect(shots.length).toBeGreaterThan(0);
		expect(Math.max(...shots)).toBeLessThan(ORDERS.arrives + 2);
		expect(isHurt(firstFoe(game))).toBe(true);
	});

	test("it comes back from a spot with nobody to shoot at", () => {
		let { archer, game } = withArcher([], { ally: { x: 60, y: 170 }, at: { x: 60, y: 165 } });
		archer.order = { foe: null, spot: { x: 160, y: 170 }, idle: 0 };
		run(game, 3);
		expect(archer.x).toBeGreaterThan(140);
		run(game, ORDERS.waits + 3);
		expect(archer.order).toBeNull();
		expect(between(archer, game.hero)).toBeLessThan(45);
	});

	test.each(["neith", "hermes"] as const)(
		"on the mission of %s it lets those who have noticed nobody be, from a spot too",
		(god) => {
			let { archer, game } = withArcher([{ species: "frost-archer", at: { x: 160, y: 70 } }], {
				ally: { x: 160, y: 160 },
				awake: false,
				god,
			});
			let foe = firstFoe(game);
			Object.assign(foe, { facing: "up", isMission: true });
			run(game, 1);
			expect(archer.target).toBeNull();
			archer.order = { foe: null, spot: { x: 160, y: 140 }, idle: 0 };
			expect(run(game, 2)).not.toContain("ally-cast");
			expect(isAwake(foe)).toBe(false);
		},
	);
});
