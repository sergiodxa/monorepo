/**
 * The blessings of most of the gods played through a fight, each beside the same moment without a god, so what is measured is only what the god adds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../test/foes";

import type { Game } from "./engine";
import type { SpellId } from "./magic/spells";
import type { Foe, GameEvent, GodId } from "./types";

import { ATHENA, HECATE, HERMES, HURT, ILLAPA, POLLUX, SKADI, SPIN, THOR } from "./balance";
import { plainWeapon } from "./gear";

/** An attack strong enough to go past a common armor. */
const BLOW = { power: 1.6, direction: { x: 0, y: 1 } } as const;

/** The kinds of what has happened since the last time. */
function heard(game: Game): GameEvent["kind"][] {
	return game.takeEvents().map(({ kind }) => kind);
}

/** A fight against a foe that stays open, right above the character. */
function duel(god: GodId | null, strong = true): { foe: Foe; game: Game } {
	let game = createFight(["skeleton"], { awake: true, god });
	let foe = firstFoe(game);
	Object.assign(foe, { x: 160, y: 125, strong, life: 50 });
	foe.armor.condition = 0;
	foe.action = { kind: "rest", time: 0, length: 60 };
	Object.assign(game.hero, { x: 160, y: 143, facing: "up" });
	return { foe, game };
}

describe("Athena", () => {
	/** The stamina one block costs, after standing still for some seconds. */
	function costOfBlock(god: GodId | null, still: number): number {
		let game = createFight([], { god });
		run(game, still, { controls: { left: true } });
		let before = game.hero.stamina;
		expect(game.strikeHero(BLOW)).toBe("blocked");
		return before - game.hero.stamina;
	}

	test("a block costs less to whoever holds their ground", () => {
		let plain = costOfBlock(null, 1);
		expect(costOfBlock("athena", 1)).toBeCloseTo(plain * ATHENA.guard, 5);
	});

	test("the armor stops what would have wounded, and only while standing", () => {
		/** What becomes of an attack a little stronger than the armor. */
		let struck = (god: GodId | null, move: number) => {
			let game = createFight([], { god, at: { x: 100, y: 165 } });
			run(game, 0.6, { controls: { move: { x: move, y: 0 } } });
			let { condition, protection } = game.hero.armor;
			let result = game.strikeHero({ ...BLOW, power: protection * condition * 1.15 });
			return { result, isShown: heard(game).includes("warded") };
		};
		expect(struck(null, 0)).toEqual({ result: "wounded", isShown: false });
		expect(struck("athena", 1)).toEqual({ result: "wounded", isShown: false });
		expect(struck("athena", 0)).toEqual({ result: "stopped", isShown: true });
	});
});

describe("Thor", () => {
	/** How long a charged hit of the hammer leaves a foe open. */
	function slam(god: GodId | null) {
		let { foe, game } = duel(god);
		game.progress.gear.left = null;
		game.progress.gear.right = plainWeapon("hammer", "iron", "hammer");
		run(game, SPIN.hold + 0.8, { controls: { right: true } });
		let happened = run(game, 1.5, { until: () => foe.action.kind === "stagger" });
		let length = foe.action.kind === "stagger" ? foe.action.length : 0;
		let learned = game.progress.pending.strength;
		return { learned, length, happened: [...happened, ...heard(game)] };
	}

	test("a heavy hit leaves the foe stunned", () => {
		let [plain, blessed] = [slam(null), slam("thor")];
		expect(blessed.length - plain.length).toBeCloseTo(THOR.stun - HURT.foe, 5);
		expect(blessed.happened).toContain("thundered");
		expect(plain.happened).not.toContain("thundered");
	});

	test("a heavy hit teaches more strength", () => {
		expect(slam("thor").learned).toBeGreaterThan(slam("tyr").learned);
	});

	test("a light hit is as it was", () => {
		let { foe, game } = duel("thor");
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		expect(foe.action).toMatchObject({ kind: "stagger", length: HURT.foe });
		expect(heard(game)).not.toContain("thundered");
	});
});

describe("Hermes", () => {
	/** Rolls through an attack, and answers the life each of the next two hits takes. */
	function answer(god: GodId | null, wait = 0) {
		let { foe, game } = duel(god);
		run(game, 0.1, { controls: { dodge: true, move: { x: 1, y: 0 } } });
		expect(game.strikeHero(BLOW)).toBe("dodged");
		let happened = run(game, 0.6 + wait);
		let taken = [0, 1].map(() => {
			let before = foe.life;
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			return before - foe.life;
		});
		return { taken, happened: [...happened, ...heard(game)] };
	}

	test("the first hit after rolling through an attack is stronger, once", () => {
		let [plain, blessed] = [answer(null), answer("hermes")];
		expect(blessed.taken[0]).toBeCloseTo(plain.taken[0]! + HERMES.bite, 5);
		expect(blessed.taken[1]).toBe(plain.taken[1]);
		expect(blessed.happened).toEqual(expect.arrayContaining(["primed", "swift"]));
		expect(plain.happened).not.toContain("primed");
	});

	test("the strength is lost when the hit takes too long", () => {
		let late = answer("hermes", HERMES.time);
		expect(late.taken[0]).toBe(late.taken[1]);
		expect(late.happened).not.toContain("swift");
	});
});

describe("Pollux", () => {
	test("each hit of a long combo gives stamina back", () => {
		let { foe, game } = duel("pollux");
		game.progress.gear.right = null;
		game.hero.stamina = 40;
		let returned = Array.from({ length: POLLUX.from + 1 }, () => {
			let before = game.hero.stamina;
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			return game.hero.stamina - before;
		});
		expect(returned).toEqual([0, 0, POLLUX.stamina, POLLUX.stamina]);
		expect(game.progress.pending.endurance).toBeGreaterThan(0);
		expect(heard(game)).toContain("flowed");
	});

	test("without him it gives nothing", () => {
		let { foe, game } = duel(null);
		game.hero.stamina = 40;
		for (let hit = 0; hit < 6; hit++) {
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		}
		expect(game.hero.stamina).toBe(40);
	});
});

/** A character with a spell on the first button, and foes where they are told, all open. */
function caster(spell: SpellId, god: GodId | null, at: ReadonlyArray<[number, number]>): Game {
	let foes = at.map(([x, y]) => ({ species: "skeleton" as const, at: { x, y }, strong: true }));
	let game = createFight(foes, { awake: true, god });
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	for (let foe of game.room.foes) {
		foe.life = 50;
		foe.armor.condition = 0;
		foe.action = { kind: "rest", time: 0, length: 60 };
	}
	Object.assign(game.hero, { x: 160, y: 165, facing: "up" });
	return game;
}

describe("Skadi", () => {
	test("her ice slows from the first spell, and a slowed foe loses more to anything", () => {
		let game = caster("shard", "skadi", [[160, 125]]);
		let foe = firstFoe(game);
		run(game, 0.05, { controls: { spells: [true] } });
		run(game, 0.8, { until: () => foe.slowed > 0 });
		expect(foe.slowed).toBeGreaterThan(0);

		let before = foe.life;
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		let cold = before - foe.life;
		expect(heard(game)).toContain("chilled");
		foe.slowed = 0;
		before = foe.life;
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		expect(cold - (before - foe.life)).toBeCloseTo(SKADI.bite, 5);
	});

	test("without her a slowed foe takes a plain hit", () => {
		let { foe, game } = duel(null);
		foe.slowed = 2;
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		expect(heard(game)).not.toContain("chilled");
	});
});

describe("Illapa", () => {
	/** How many foes of a row one spell thrown at the first of them reaches. */
	function reached(god: GodId | null, gap: number, spell: SpellId = "spark"): number {
		let row = [0, 1, 2, 3].map((index): [number, number] => [160 + index * gap, 125]);
		let game = caster(spell, god, row);
		run(game, 0.05, { controls: { spells: [true] } });
		run(game, 0.8);
		return game.room.foes.filter(({ life }) => life < 50).length;
	}

	test("lightning jumps to the foes near the one it strikes, one after another", () => {
		expect(reached(null, 36)).toBe(1);
		expect(reached("illapa", 36)).toBe(1 + ILLAPA.jumps);
	});

	test("so does an echo", () => {
		expect(reached(null, 36, "echo-wave")).toBe(1);
		expect(reached("illapa", 36, "echo-wave")).toBe(1 + ILLAPA.jumps);
	});

	test("it does not reach one too far", () => {
		expect(reached("illapa", ILLAPA.reach + 8)).toBe(1);
	});
});

describe("Hecate", () => {
	/** Casts the spells of some slots, one after another, with all the time and the foe they need. */
	function castAll(
		god: GodId | null,
		slots: number[],
	): { costs: number[]; losses: number[]; game: Game } {
		let { foe, game } = duel(god);
		let known: SpellId[] = ["fireball", "shard", "spark"];
		game.progress.magic.slots = known.map((spell) => ({ spell, level: 1, uses: 0 }));
		let costs: number[] = [];
		let losses: number[] = [];
		for (let slot of slots) {
			run(game, 6);
			Object.assign(foe, { x: 160, y: 125, life: 50, burning: 0 });
			foe.action = { kind: "rest", time: 0, length: 60 };
			let { mana } = game.magic;
			let spells = [0, 1, 2].map((one) => one === slot);
			run(game, 0.05, { controls: { spells } });
			run(game, 1 / 60);
			costs.push(mana - game.magic.mana);
			run(game, 0.4);
			losses.push(50 - foe.life);
		}
		return { costs, losses, game };
	}

	test("a spell other than the last one costs less and is marked, and the same one again is plain", () => {
		let { costs, game } = castAll("hecate", [0, 1, 1]);
		let plain = castAll(null, [0, 1, 1]);

		expect(costs[0]).toBeCloseTo(plain.costs[0]!, 1);
		expect(costs[1]).toBeCloseTo(plain.costs[1]! * (1 - HECATE.saves), 1);
		expect(costs[2]).toBeCloseTo(plain.costs[2]!, 1);
		expect(game.progress.growth.record.feats.hecate).toBe(1);
		expect(plain.game.progress.growth.record.feats.hecate).toBe(0);
	});

	test("a spell other than the last one takes more life from who it reaches", () => {
		let [, helped = 0] = castAll("hecate", [0, 1]).losses;
		let [, plain = 0] = castAll(null, [0, 1]).losses;

		expect(plain).toBeGreaterThan(0);
		expect(helped).toBeGreaterThan(plain);
	});

	test("tells before casting which spells she would help", () => {
		let { game } = castAll("hecate", [2]);

		expect([0, 1, 2].map((slot) => game.magic.status(slot)!.isWoven)).toEqual([true, true, false]);
	});
});

describe("Ogún", () => {
	/** One swing of the heavy sword through some foes in front: the life each lost, and what happened. */
	function sweep(god: GodId | null, count: number) {
		let game = createFight(
			Array.from({ length: count }, () => "skeleton" as const),
			{ awake: true, god },
		);
		game.progress.gear.left = null;
		game.progress.gear.right = plainWeapon("heavy", "iron", "heavy-sword");
		Object.assign(game.hero, { x: 160, y: 143, facing: "up" });
		for (let [index, foe] of game.room.foes.entries()) {
			Object.assign(foe, { x: 146 + index * 14, y: 122, life: 50 });
			foe.armor.condition = 0;
			foe.action = { kind: "rest", time: 0, length: 60 };
		}
		let happened = run(game, 0.05, { controls: { right: true } });
		happened.push(...run(game, 1));
		let taken = game.room.foes.map(({ life }) => 50 - life);
		return { happened, learned: game.progress.pending.strength, taken };
	}

	test("each foe past the first makes the swing take more life from all of them", () => {
		let [plain, blessed] = [sweep("tyr", 3), sweep("ogun", 3)];
		expect(plain.taken.every((life) => life > 0)).toBe(true);
		for (let [index, life] of blessed.taken.entries()) {
			expect(life).toBeGreaterThan(plain.taken[index]!);
		}
		expect(blessed.happened).toContain("reaped");
		expect(plain.happened).not.toContain("reaped");
	});

	test("a swing that reaches one foe is as it was", () => {
		let [plain, blessed] = [sweep("tyr", 1), sweep("ogun", 1)];
		expect(blessed.taken).toEqual(plain.taken);
		expect(blessed.happened).not.toContain("reaped");
	});

	test("what a swing sets off counts as part of that swing", () => {
		let game = createFight(["skeleton", "skeleton", "skeleton"], { awake: true, god: "ogun" });
		let { gear, growth } = game.progress;
		gear.left = null;
		gear.right = plainWeapon("heavy", "iron", "heavy-sword");
		gear.right.properties = [{ effect: "explode", amount: 1 }];
		growth.mission = { state: "taken", tries: 0, god: "ogun", floor: game.floor };
		game.trip = { ...game.trip, attempt: { left: 5, escapes: 0 } };
		Object.assign(game.hero, { x: 160, y: 143, facing: "up" });
		for (let [index, foe] of game.room.foes.entries()) {
			Object.assign(foe, { x: 160, y: 122 - index * 20, life: 0.1, isMission: true });
			foe.armor.condition = 0;
			foe.action = { kind: "rest", time: 0, length: 60 };
		}
		run(game, 0.05, { controls: { right: true } });
		run(game, 1);
		expect(game.room.foes).toEqual([]);
		expect(game.progress.growth.mission.state).toBe("won");
	});
});
