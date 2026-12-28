/**
 * Metal played with the buttons of the game: the nail that gets through armor, the chain that hauls a foe and the
 * magnet that gathers them, neither past what is solid nor with whoever fights alone, and the beast that runs
 * through a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Controls, Foe, FoeSpecies, Vector } from "../types";
import type { RoomWorld } from "../world/types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { ALLIES } from "../allies/kinds/index";
import { createAlly } from "../allies/state";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS } from "../engine";

import type { SpellId } from "./spells";

import { CLAMP, HOOK, MAGNET } from "./branches/metal/balance";
import { SPELLBOOK, statsAt } from "./spells";

/** Where the character of these tests stands, looking up. */
const HERO: Vector = { x: 160, y: 165 };

/** The life of every foe, which no test takes whole. */
const LIFE = 1000;

/** Holds the button of the first spell. */
const HELD: Partial<Controls> = { spells: [true] };

/** The things of a room no foe is ever taken over. */
const HOLES = { lava: "l", "deep water": "w" } as const;

/** A character who knows a spell of metal, with foes that take any number of hits and do nothing. */
function mage(
	spell: SpellId,
	at: ReadonlyArray<Vector> = [],
	{ level = 1, species = "skeleton" }: { level?: number; species?: FoeSpecies } = {},
): Game {
	let game = createFight(
		at.map(() => species),
		{ awake: true },
	);
	Object.assign(game.hero, HERO, { facing: "up" });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = 100;
	game.magic.rest(game.magicStats);
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(
			foe,
			{ life: LIFE, armor: { protection: 0, condition: 0 }, shield: null },
			at[index],
		);
		foe.action = { kind: "stagger", time: 0, length: 600, push: { x: 0, y: 0 } };
	}
	return game;
}

/** Says the chant to its end and lets the spell go, up to where the character stands or a direction. */
function cast(game: Game, spell: SpellId, aim?: Vector): void {
	let { chant } = SPELLBOOK[spell].numbers;
	let controls = aim === undefined ? HELD : { ...HELD, aim };
	run(game, Math.max(chant + 0.05, FIXED_STEP), { controls });
	game.step(NO_CONTROLS);
}

/** The life a foe has lost. */
function lost(foe: Foe): number {
	return LIFE - foe.life;
}

/** How far a foe is from the character. */
function farOf({ hero }: Game, foe: Vector): number {
	return Math.hypot(foe.x - hero.x, foe.y - hero.y);
}

/** Puts something else on some rows of the floor, all along the room. */
function flood(game: Game, rows: ReadonlyArray<number>, tile: string): void {
	let ground = game.room.tiles.map((_, index) => (rows.includes(index) ? tile : ".").repeat(20));
	game.room.world = {
		style: "rivers",
		detail: null,
		rules: [],
		ground,
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
}

describe("a nail", () => {
	test("gets through armor that stops any other hit as strong", () => {
		let hurt = (spell: SpellId, stops: number): number => {
			let game = mage(spell, [{ x: 160, y: 110 }]);
			firstFoe(game).armor = { protection: stops / 1000, condition: 1000 };
			cast(game, spell);
			run(game, 1);
			return lost(firstFoe(game));
		};
		let [nail, rock] = [statsAt("nail", 1).power, statsAt("rock", 1).power];
		expect(hurt("nail", nail * 1.5)).toBeCloseTo(hurt("nail", 0));
		expect(hurt("nail", nail * 2.5)).toBe(0);
		expect(hurt("rock", rock * 1.5)).toBe(0);
	});

	test("goes through foes from level 5, and three leave from level 10", () => {
		let row = [
			{ x: 160, y: 130 },
			{ x: 160, y: 95 },
		];
		let reached = [1, 5].map((level) => {
			let game = mage("nail", row, { level });
			cast(game, "nail");
			run(game, 1);
			return game.room.foes.filter((foe) => lost(foe) > 0).length;
		});
		expect(reached).toEqual([1, 2]);
		let third = mage("nail", [], { level: 10 });
		cast(third, "nail");
		expect(third.magic.field.bolts).toHaveLength(3);
	});
});

describe("a chain", () => {
	test("hurts the first foe in its way and drags it beside the character", () => {
		let game = mage("chains", [
			{ x: 160, y: 80 },
			{ x: 160, y: 62 },
		]);
		let [near, behind] = game.room.foes as [Foe, Foe];
		cast(game, "chains");
		run(game, 1.2);
		expect(lost(near)).toBeGreaterThan(0);
		expect(farOf(game, near)).toBeLessThan(HOOK.near + 6);
		expect(farOf(game, near)).toBeGreaterThan(HOOK.near - 3);
		expect(lost(behind)).toBe(0);
		expect(game.magic.field.zones).toEqual([]);
	});

	test("lets go of nobody past its length, and goes further from level 5", () => {
		let caught = [1, 5].map((level) => {
			let game = mage("chains", [{ x: 40 + HOOK.reach + 25, y: 150 }], { level });
			Object.assign(game.hero, { x: 40, y: 150, facing: "right" });
			cast(game, "chains", { x: 1, y: 0 });
			run(game, 1.2);
			return lost(firstFoe(game)) > 0;
		});
		expect(caught).toEqual([false, true]);
	});

	test("stops at a pillar", () => {
		let game = mage("chains", [{ x: 120, y: 74 }]);
		Object.assign(game.hero, { x: 120, y: 112 });
		cast(game, "chains");
		run(game, 1.2);
		expect(lost(firstFoe(game))).toBe(0);
		expect(firstFoe(game)).toMatchObject({ x: 120, y: 74 });
	});

	test.each(Object.entries(HOLES))("neither crosses %s nor drags a foe into it", (_, tile) => {
		let across = mage("chains", [{ x: 160, y: 80 }]);
		flood(across, [7], tile);
		cast(across, "chains");
		run(across, 1.2);
		expect(firstFoe(across)).toMatchObject({ x: 160, y: 80, life: LIFE });
		let caught = mage("chains", [{ x: 160, y: 80 }]);
		cast(caught, "chains");
		run(caught, 1, { until: () => lost(firstFoe(caught)) > 0 });
		flood(caught, [7], tile);
		run(caught, 1.2);
		expect(firstFoe(caught).y).toBeLessThanOrEqual(7 * 16);
	});

	test.each(["minotaur", "talos"] as const)(
		"hurts %s and leaves them where they are",
		(species) => {
			let game = mage("chains", [{ x: 160, y: 80 }], { species });
			let foe = firstFoe(game);
			let { x, y } = foe;
			cast(game, "chains");
			run(game, 1.2);
			expect(lost(foe)).toBeGreaterThan(0);
			expect(foe).toMatchObject({ x, y });
		},
	);

	test("three catch a foe each from level 20, and none twice", () => {
		let game = mage(
			"chains",
			[
				{ x: 160, y: 108 },
				{ x: 186, y: 104 },
				{ x: 134, y: 104 },
			],
			{ level: 20 },
		);
		cast(game, "chains");
		run(game, 1.2);
		for (let foe of game.room.foes) {
			expect(lost(foe)).toBeGreaterThan(0);
			expect(farOf(game, foe)).toBeLessThan(HOOK.near + 18);
		}
		let losses = game.room.foes.map(lost);
		expect(Math.max(...losses) / Math.min(...losses)).toBeLessThan(1.8);
	});
});

describe("a magnet", () => {
	/** Foes around the place a magnet opens at. */
	const AROUND: ReadonlyArray<Vector> = [
		{ x: 160, y: 105 },
		{ x: 200, y: 115 },
		{ x: 125, y: 112 },
	];

	test("gathers the foes around it, and closes on them all once", () => {
		let game = mage("magnet", AROUND);
		cast(game, "magnet");
		let [zone] = game.magic.field.zones;
		run(game, MAGNET.time - 0.1);
		expect(game.room.foes.map(lost)).toEqual([0, 0, 0]);
		for (let foe of game.room.foes) {
			expect(Math.hypot(foe.x - zone!.x, foe.y - zone!.y)).toBeLessThan(CLAMP.radius);
		}
		run(game, 0.3);
		let losses = game.room.foes.map(lost);
		expect(Math.min(...losses)).toBeGreaterThan(0);
		run(game, 2);
		expect(game.room.foes.map(lost)).toEqual(losses);
	});

	test("closes a second time from level 35", () => {
		let taken = [34, 35].map((level) => {
			let game = mage("magnet", [AROUND[0]!], { level });
			cast(game, "magnet");
			run(game, MAGNET.time + CLAMP.after + 0.5);
			return lost(firstFoe(game));
		});
		expect(taken[1]!).toBeGreaterThan(taken[0]! * 1.3);
	});

	test.each(["minotaur", "talos"] as const)("never moves %s", (species) => {
		let game = mage("magnet", [{ x: 160, y: 100 }], { species });
		let foe = firstFoe(game);
		cast(game, "magnet", { x: 0.35, y: -1 });
		let { x, y } = foe;
		run(game, MAGNET.time + 0.5);
		expect(foe).toMatchObject({ x, y });
	});

	test("draws nobody over a hole", () => {
		let game = mage("magnet", [{ x: 160, y: 80 }]);
		flood(game, [6, 7], HOLES.lava);
		game.hero.y = 170;
		cast(game, "magnet");
		game.magic.field.zones[0]!.y = 135;
		run(game, MAGNET.time);
		expect(firstFoe(game).y).toBeLessThanOrEqual(6 * 16);
	});

	test("bends the shots of foes to its middle, and swallows them", () => {
		let shoot = (hasMagnet: boolean): { bent: number; left: number } => {
			let game = mage("magnet");
			cast(game, "magnet");
			if (!hasMagnet) game.magic.field.zones = [];
			let shot = { x: 100, y: 70, velocity: { x: 120, y: 0 }, power: 1, returned: false };
			game.arrows.push(shot);
			run(game, 0.25);
			let bent = shot.velocity.y;
			run(game, 0.6);
			return { bent, left: game.arrows.length };
		};
		expect(shoot(false)).toEqual({ bent: 0, left: 1 });
		let { bent, left } = shoot(true);
		expect(bent).toBeGreaterThan(0);
		expect(left).toBe(0);
	});
});

describe("the iron beast", () => {
	/** A beast in the open, beside the character, with a row of foes ahead of it. */
	function ranch(row: ReadonlyArray<Vector>, level = 1) {
		let game = mage("iron-beast", row, { level });
		let ally = createAlly("iron-beast", { x: 60, y: 150 }, { level });
		ally.action = { kind: "free", time: 0 };
		game.allies.push(ally);
		return { ally, game };
	}

	test("runs in a straight line through a row, and hits each one once a run", () => {
		let { ally, game } = ranch([
			{ x: 120, y: 150 },
			{ x: 150, y: 150 },
			{ x: 180, y: 150 },
		]);
		run(game, 4, { until: () => ally.action.kind === "strike" });
		run(game, 1, { until: () => ally.action.kind !== "strike" });
		let losses = game.room.foes.map(lost);
		expect(Math.min(...losses)).toBeGreaterThan(0);
		expect(Math.max(...losses) / Math.min(...losses)).toBeLessThan(1.6);
		expect(ally.x).toBeGreaterThan(170);
	});

	test("does not charge at a foe behind a pillar until its way is clear", () => {
		let { ally, game } = ranch([{ x: 120, y: 74 }]);
		Object.assign(ally, { x: 120, y: 116 });
		run(game, 6, { until: () => ally.action.kind === "strike" });
		expect(ally.action.kind).toBe("strike");
		expect(Math.abs(ally.x - 120) + Math.abs(ally.y - 116)).toBeGreaterThan(8);
	});

	test("charges twice in a row from level 35", () => {
		let runs = [34, 35].map((level) => {
			let { ally, game } = ranch([{ x: 130, y: 150 }], level);
			let count = 0;
			let was = "free";
			run(game, 6, {
				until: () => {
					let { kind } = ally.action;
					if (kind === "strike" && was !== "strike") count++;
					was = kind;
					return kind === "rest";
				},
			});
			return count;
		});
		expect(runs).toEqual([1, 2]);
	});

	test("walks beside an elemental", () => {
		expect(ALLIES["iron-beast"].isElemental).toBe(false);
	});
});
