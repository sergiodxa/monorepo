/**
 * Tests for the nature of each being an ancestral spell calls: what makes it fight like no other ally,
 * played through the steps of a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Arrow, Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { mindOf } from "../foes/mind";
import { isAwake } from "../foes/state";
import { SPELLBOOK } from "../magic/spells";

import type { AllyKind } from "./kinds/index";
import type { Ally } from "./state";

import { bringAllies } from "./company";
import { hitFoe } from "./hits";
import { ALLIES } from "./kinds/index";
import { chooseQuarry, createAlly, isOpenToHits } from "./state";

/** The beings of an element or of plain magic. */
const BEINGS = [
	"golem",
	"fire-elemental",
	"ice-elemental",
	"thunder-elemental",
	"air-elemental",
	"light-elemental",
	"shadow",
	"energy-spirit",
] as const satisfies ReadonlyArray<AllyKind>;

/** Puts a risen ally in a fight. */
function join(game: Game, kind: AllyKind, at: Vector, level = 1): Ally {
	let ally = createAlly(kind, at, { level });
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return ally;
}

/** Leaves an ally without striking for as long as a test lasts. */
function hold(ally: Ally): void {
	ally.action = { kind: "rest", time: 0, length: 1000 } as Ally["action"];
}

test("every being is ancestral, takes a chant and is the only one of its kind", () => {
	for (let kind of BEINGS) {
		let { spell } = ALLIES[kind];
		expect(SPELLBOOK[spell]).toMatchObject({ rank: "ancestral" });
		expect(SPELLBOOK[spell].numbers.chant).toBeGreaterThan(0);
	}
});

describe("the being of fire", () => {
	const TRAIL = ALLIES["fire-elemental"].trail!;

	test("leaves embers as it walks, which go out after a while", () => {
		let game = createFight([]);
		let ally = join(game, "fire-elemental", { x: 60, y: 120 });
		run(game, 1.5);
		expect(ally.embers.length).toBeGreaterThan(3);
		hold(ally);
		run(game, TRAIL.lasts + 0.1);
		expect(ally.embers.length).toBeLessThanOrEqual(1);
	});

	test("its embers burn the foe that steps on them, and nobody else", () => {
		let game = createFight(["skeleton"], { awake: true });
		let foe = firstFoe(game);
		foe.life = 1e6;
		let ally = join(game, "fire-elemental", { x: 40, y: 180 });
		hold(ally);
		run(game, 0.1);
		expect(foe.burning).toBe(0);
		ally.embers.push({ x: foe.x, y: foe.y, time: 0 });
		run(game, 0.05);
		expect(foe.burning).toBeGreaterThan(0);
		expect(game.hero.burning).toBe(0);
	});

	test("its embers stay behind when it goes through a door", () => {
		let game = createFight([]);
		let ally = join(game, "fire-elemental", { x: 60, y: 120 });
		run(game, 1);
		expect(ally.embers.length).toBeGreaterThan(1);
		bringAllies(game);
		expect(ally.embers).toEqual([]);
	});

	test("a boss walks over its embers and takes its blows without catching fire", () => {
		let game = createFight([{ species: "minotaur", at: { x: 160, y: 80 } }], { awake: true });
		let boss = firstFoe(game);
		let ally = join(game, "fire-elemental", { x: 40, y: 180 }, 35);
		ally.embers.push({ x: boss.x, y: boss.y, time: 0 });
		hitFoe(game, ally, boss, { direction: { x: 0, y: -1 } });
		run(game, 0.05);
		expect(boss.burning).toBe(0);
	});
});

describe("the being of ice", () => {
	const CHILL = ALLIES["ice-elemental"].chill!;

	/** Whether a foe this far from it ends up slowed. */
	function isSlowedAt(far: number, level = 1): boolean {
		let game = createFight([{ species: "skeleton", at: { x: 60, y: 120 } }], { awake: true });
		let foe = firstFoe(game);
		foe.life = 1e6;
		hold(join(game, "ice-elemental", { x: foe.x + far, y: foe.y }, level));
		run(game, 0.05);
		return foe.slowed > 0;
	}

	test("slows every foe near it with no blow, and those further go on as they were", () => {
		expect(isSlowedAt(CHILL.radius - 6)).toBe(true);
		expect(isSlowedAt(CHILL.wider - 6)).toBe(false);
	});

	test("its cold reaches further from level 10 of its spell", () => {
		expect(isSlowedAt(CHILL.wider - 6, 9)).toBe(false);
		expect(isSlowedAt(CHILL.wider - 6, 10)).toBe(true);
	});

	test("the character keeps their pace beside it", () => {
		let game = createFight([]);
		hold(join(game, "ice-elemental", { x: game.hero.x + 20, y: game.hero.y }));
		run(game, 0.2);
		expect(game.hero.slowed).toBe(0);
	});
});

describe("the being of thunder", () => {
	const LEAPS = ALLIES["thunder-elemental"].leaps!;

	/** How many leaps follow its first blow in a crowd that never falls, and the foes it hits. */
	function crowd(level: number): { leaps: number; struck: number } {
		let foes = [60, 90, 120, 150, 180, 210].map((x) => {
			return { species: "skeleton", at: { x, y: 112 } } as const;
		});
		let game = createFight(foes, { awake: true });
		for (let foe of game.room.foes) {
			Object.assign(foe, { life: 1e6 });
			foe.action = { kind: "stagger", time: 0, length: 1000, push: { x: 0, y: 0 } };
		}
		let ally = join(game, "thunder-elemental", { x: 40, y: 112 }, level);
		let told = run(game, 3, { until: () => ally.action.kind === "rest" });
		return { leaps: told.filter((kind) => kind === "ally-leap").length, struck: ally.leapt.length };
	}

	test("goes from one foe to the next with a single signal, and hits each once", () => {
		expect(crowd(1)).toEqual({ leaps: LEAPS.count, struck: LEAPS.count + 1 });
	});

	test("reaches more of them from level 10 of its spell", () => {
		expect(crowd(9).leaps).toBe(LEAPS.count);
		expect(crowd(10).leaps).toBe(LEAPS.more);
	});

	test("strikes once and rests when there is only one foe", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 120 } }], { awake: true });
		firstFoe(game).life = 1e6;
		let ally = join(game, "thunder-elemental", { x: 160, y: 140 });
		let told = run(game, 3, { until: () => ally.action.kind === "rest" });
		expect(told.filter((kind) => kind === "ally-swing")).toHaveLength(1);
		expect(told).not.toContain("ally-leap");
	});
});

describe("the being of air", () => {
	const AIR = ALLIES["air-elemental"];

	/** A shot of a foe that flies down a column of the room. */
	function shootDown(game: Game, x: number): Arrow {
		let arrow: Arrow = { x, y: 60, velocity: { x: 0, y: 120 }, power: 1, returned: false };
		game.arrows.push(arrow);
		return arrow;
	}

	test("drags the foes around it together while it signals a blow", () => {
		let foes = [
			{ species: "skeleton", at: { x: 60, y: 112 } },
			{ species: "skeleton", at: { x: 140, y: 112 } },
		] as const;
		let game = createFight(foes, { awake: true });
		for (let foe of game.room.foes) {
			foe.life = 1e6;
			foe.action = { kind: "stagger", time: 0, length: 1000, push: { x: 0, y: 0 } };
		}
		let ally = join(game, "air-elemental", { x: 100, y: 112 });
		ally.action = { kind: "windup", time: 0, aim: { x: 1, y: 0 } };
		run(game, AIR.windup / 2);
		let [left, right] = game.room.foes;
		expect(right!.x - left!.x).toBeLessThan(50);
	});

	test("turns aside a shot that would have reached whoever stands behind it", () => {
		let game = createFight([], { at: { x: 160, y: 165 } });
		hold(join(game, "air-elemental", { x: 160, y: 130 }));
		let arrow = shootDown(game, 158);
		let told = run(game, 2);
		expect(told.filter((kind) => kind === "ally-turned")).toHaveLength(1);
		expect(told).not.toContain("wounded");
		expect(game.allies[0]!.life).toBe(1);
		expect(Math.abs(arrow.velocity.x)).toBeGreaterThan(Math.abs(arrow.velocity.y));
	});

	test("lets a shot far from it go on", () => {
		let game = createFight([], { at: { x: 260, y: 165 } });
		hold(join(game, "air-elemental", { x: 60, y: 130 }));
		let arrow = shootDown(game, 230);
		run(game, 0.5);
		expect(arrow.turned).toBeUndefined();
	});

	test.each([
		[19, false],
		[20, true],
	])("at level %d of its spell, a shot that goes back at the foes is %s", (level, goesBack) => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 64 } }], { awake: true });
		let foe = firstFoe(game);
		foe.action = { kind: "stagger", time: 0, length: 1000, push: { x: 0, y: 0 } };
		hold(join(game, "air-elemental", { x: 160, y: 140 }, level));
		shootDown(game, 160).y = 90;
		let told = run(game, 1.5);
		expect(told.includes("hit") || told.includes("stopped")).toBe(goesBack);
	});
});

describe("the being of light", () => {
	const LIGHT = ALLIES["light-elemental"];

	/** The foe after a single flash of a being this far from it. */
	function dazzled(level = 1): { lost: number; stunned: boolean } {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 120 } }], {
			at: { x: 160, y: 165 },
			awake: true,
		});
		let foe = firstFoe(game);
		Object.assign(foe, { life: 1e6, action: { kind: "hunt", time: 0 } });
		let ally = join(game, "light-elemental", { x: 160, y: 145 }, level);
		ally.action = { kind: "windup", time: LIGHT.windup, aim: { x: 0, y: -1 } };
		run(game, 0.02);
		return { lost: mindOf(foe).lost, stunned: foe.action.kind === "stagger" };
	}

	test("its flash leaves the foes around it unable to see", () => {
		expect(dazzled().lost).toBeGreaterThan(LIGHT.flashes!.blinds - 0.1);
	});

	test("hurts the foe it was sent at even when that one has noticed nobody", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 120 } }], {
			at: { x: 160, y: 200 },
		});
		let foe = firstFoe(game);
		foe.facing = "up";
		let ally = join(game, "light-elemental", { x: 160, y: 150 });
		ally.order = { foe, spot: { x: foe.x, y: foe.y }, idle: 0 };
		expect(run(game, 2)).toContain("hit");
	});

	test("stays with the character while the foes are far from them", () => {
		let game = createFight([{ species: "skeleton", at: { x: 40, y: 60 } }], {
			at: { x: 260, y: 160 },
			awake: true,
		});
		let foe = firstFoe(game);
		foe.life = 1e6;
		foe.action = { kind: "stagger", time: 0, length: 1000, push: { x: 0, y: 0 } };
		let ally = join(game, "light-elemental", { x: 240, y: 160 });
		run(game, 1);
		expect(ally.target).toBeNull();
	});

	/** The stamina and the mana the character gets back in a while beside it. */
	function regained(level: number | null): { mana: number; stamina: number } {
		let game = createFight([]);
		if (level !== null)
			hold(join(game, "light-elemental", { ...at(game), x: at(game).x + 20 }, level));
		game.hero.stamina = 0;
		game.magic.mana = 0;
		run(game, 0.5);
		return { mana: game.magic.mana, stamina: game.hero.stamina };
	}

	/** Where the character stands. */
	function at({ hero }: Game): Vector {
		return { x: hero.x, y: hero.y };
	}

	test("gives stamina back to the character beside it, more of it at level 5, and mana at level 20", () => {
		let [alone, first, fifth, twentieth] = [null, 1, 5, 20].map(regained);
		expect(first!.stamina).toBeGreaterThan(alone!.stamina + 1);
		expect(fifth!.stamina).toBeGreaterThan(first!.stamina + 1);
		expect(fifth!.mana).toBeCloseTo(alone!.mana);
		expect(twentieth!.mana).toBeGreaterThan(alone!.mana);
	});
});

describe("the shadow", () => {
	const STALKS = ALLIES.shadow.stalks!;

	/** A fight with foes that stand still, a shadow on the other side of them, and nobody hurt yet. */
	function ambush(xs: number[], level = 1): { ally: Ally; game: Game } {
		let foes = xs.map((x) => ({ species: "skeleton", at: { x, y: 112 } }) as const);
		let game = createFight(foes, { awake: true });
		for (let foe of game.room.foes) {
			Object.assign(foe, { life: 1e6, facing: "right" });
			foe.action = { kind: "stagger", time: 0, length: 1000, push: { x: 0, y: 0 } };
		}
		return { ally: join(game, "shadow", { x: 220, y: 150 }, level), game };
	}

	test("comes out behind a foe and strikes its back", () => {
		let { ally, game } = ambush([160]);
		let told = run(game, 0.05);
		expect(told).toContain("ally-appear");
		expect(ally.x).toBeLessThan(160);
		expect(ally.facing).toBe("right");
		expect(run(game, 1)).toContain("hit");
	});

	test("no foe notices it or goes for it", () => {
		let quiet = createFight(["skeleton"], { at: { x: 280, y: 190 } });
		let idle = firstFoe(quiet);
		hold(join(quiet, "shadow", { x: idle.x, y: idle.y + 20 }));
		run(quiet, 1);
		expect(isAwake(idle)).toBe(false);

		let { ally, game } = ambush([160]);
		let foe = firstFoe(game);
		expect(chooseQuarry(game, foe, ally)).toBe(game.hero);
	});

	test("can be hit while it shows itself, and by nobody once it has hidden", () => {
		let { ally } = ambush([160]);
		expect(isOpenToHits(ally)).toBe(false);
		ally.action = { kind: "windup", time: 0, aim: { x: 1, y: 0 } };
		expect(isOpenToHits(ally)).toBe(true);
		ally.action = { kind: "rest", time: STALKS.veils / 2 };
		expect(isOpenToHits(ally)).toBe(true);
		ally.action = { kind: "rest", time: STALKS.veils * 2 };
		expect(isOpenToHits(ally)).toBe(false);
	});

	test.each([
		[19, 1],
		[20, 2],
	])("at level %d of its spell it strikes %d foes before it hides", (level, count) => {
		let { ally, game } = ambush([90, 160], level);
		run(game, 4, { until: () => ally.action.kind === "rest" });
		expect(ally.leapt).toHaveLength(count);
	});
});
