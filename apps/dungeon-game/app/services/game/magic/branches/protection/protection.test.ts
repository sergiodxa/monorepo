/**
 * The spells of protection played with the buttons of the game: what each stops at its first level and with each of
 * its effects, how foes go around a wall and come back from stone, and where the warrior of marble stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../../../test/foes";
import type { Ally } from "../../../allies/state";
import type { Game } from "../../../engine";
import type { Foe, Vector } from "../../../types";
import type { SpellId } from "../../spells";

import { createFight, firstFoe, run } from "../../../../../test/foes";
import { describeAllies, restoreAllies } from "../../../allies/company";
import { strikeAlly } from "../../../allies/hits";
import { createAlly, wholeOfAlly } from "../../../allies/state";
import { NO_CONTROLS } from "../../../engine";
import { isStone } from "../../../foes/stone";
import { blowOf } from "../../../last-blow";
import { strikeFoe, strikeHero } from "../../../strikes";
import { SPELLBOOK } from "../../spells";

import { BARRIER, GAZE, SHIELDS } from "./balance";

/** Where the character of these tests stands, looking up. */
const HERO: Vector = { x: 160, y: 165 };

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at?: ReadonlyArray<Vector>;
	/** Whether the foes fight instead of standing there. */
	fights?: boolean;
}

/** Somebody who knows a spell of protection, in front of foes that take any number of hits. */
function keeper(
	spell: SpellId,
	{ at = [], fights = false, foes = ["skeleton"], level = 1 }: Setting = {},
): Game {
	let game = createFight(foes, { awake: true });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = 100;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: 1000 }, at[index]);
		if (!fights) foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
	}
	return game;
}

/** Says the chant to its end and lets the spell go. */
function cast(game: Game, spell: SpellId): void {
	run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** Somebody the character called, ready to fight at a place. */
function join(game: Game, at: Vector, level = 1): Ally {
	let ally = createAlly("marble-warrior", at, { level });
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return ally;
}

/** A blow of the first foe on the character, and whether it hurt. */
function suffer(game: Game, direction: Vector = { x: 0, y: 1 }, strong = false): boolean {
	let { wounds } = game.hero;
	game.hero.safe = 0;
	strikeHero(game, { power: 60, direction, strong, by: blowOf(game.room, firstFoe(game)) });
	return game.hero.wounds > wounds;
}

/** A shot of the first foe that comes down from a point. */
function shoot(game: Game, from: Vector): void {
	let by = blowOf(game.room, firstFoe(game));
	game.arrows.push({ ...from, velocity: { x: 0, y: 150 }, power: 60, returned: false, by });
}

/** Strikes a foe with the weapon, and answers the life it took. */
function strike(game: Game, foe: Foe, isHeavy = false): number {
	let { life } = foe;
	let action = { kind: "swing", weapon: "long-sword", step: 0, isHeavy, time: 0 };
	game.hero.action = action as unknown as Game["hero"]["action"];
	strikeFoe(game, foe, { power: 1000, direction: { x: 0, y: -1 } });
	game.hero.action = { kind: "free" };
	return life - foe.life;
}

/** Whether something reached a foe, in its life or in its armor. */
function isStruck({ armor, life }: Foe): boolean {
	return life < 1000 || armor.condition < 1;
}

describe("Barrier", () => {
	test("shoves whoever stands in front, and nobody behind", () => {
		let at = [
			{ x: 160, y: 140 },
			{ x: 160, y: 190 },
		];
		let game = keeper("barrier", { foes: ["skeleton", "skeleton"], at });
		cast(game, "barrier");
		run(game, 0.4);
		let [ahead, behind] = game.room.foes as [Foe, Foe];
		expect(ahead.y).toBeLessThan(135);
		expect(ahead.life).toBeLessThan(1000);
		expect(behind.life).toBe(1000);
	});

	test("stops four hits from the front, and none from behind", () => {
		let game = keeper("barrier", { at: [{ x: 160, y: 90 }] });
		cast(game, "barrier");
		expect(suffer(game, { x: 0, y: -1 })).toBe(true);
		for (let hit = 0; hit < BARRIER.stops; hit++) expect(suffer(game)).toBe(false);
		expect(suffer(game)).toBe(true);
	});

	test("spends itself on one strong hit", () => {
		let game = keeper("barrier", { at: [{ x: 160, y: 90 }] });
		cast(game, "barrier");
		expect(suffer(game, { x: 0, y: 1 }, true)).toBe(false);
		expect(suffer(game)).toBe(true);
	});

	test("sends a shot back at whoever shot it", () => {
		let game = keeper("barrier", { at: [{ x: 160, y: 80 }] });
		cast(game, "barrier");
		shoot(game, { x: 160, y: 130 });
		run(game, 1);
		expect(game.hero.wounds).toBe(0);
		expect(isStruck(firstFoe(game))).toBe(true);
	});

	test("ends by itself, later from level 5", () => {
		for (let [level, isUp] of [
			[1, false],
			[5, true],
		] as const) {
			let game = keeper("barrier", { level, at: [{ x: 160, y: 90 }] });
			cast(game, "barrier");
			run(game, BARRIER.time + 0.2);
			expect(suffer(game)).toBe(!isUp);
		}
	});

	test("hurts whoever strikes it from close from level 10", () => {
		for (let level of [9, 10]) {
			let game = keeper("barrier", { level });
			cast(game, "barrier");
			let { armor } = firstFoe(game);
			Object.assign(firstFoe(game), {
				x: 160,
				y: 135,
				life: 1000,
				armor: { ...armor, condition: 1 },
			});
			suffer(game);
			expect(isStruck(firstFoe(game))).toBe(level === 10);
		}
	});
});

describe("Wall of Shields", () => {
	test("rises ahead, across the way, and shoves whoever it rises under", () => {
		let game = keeper("shield-wall", { at: [{ x: 170, y: 128 }] });
		cast(game, "shield-wall");
		run(game, 0.3);
		let [wall] = game.magic.field.zones;
		expect(wall).toMatchObject({ kind: "shields" });
		expect(wall!.y).toBeLessThan(HERO.y);
		expect(Math.abs(wall!.half.x)).toBeCloseTo(SHIELDS.half);
		expect(firstFoe(game).y).toBeLessThan(128);
	});

	test("lets the character through and stops a shot", () => {
		let game = keeper("shield-wall", { at: [{ x: 60, y: 70 }] });
		cast(game, "shield-wall");
		shoot(game, { x: 160, y: 90 });
		run(game, 1);
		expect(game.hero.wounds).toBe(0);
		expect(game.arrows).toHaveLength(0);
		run(game, 1.2, { controls: { move: { x: 0, y: -1 } } });
		expect(game.hero.y).toBeLessThan(game.magic.field.zones[0]!.y - 10);
	});

	test("stops a blow from the other side", () => {
		let game = keeper("shield-wall");
		cast(game, "shield-wall");
		Object.assign(firstFoe(game), { x: 160, y: 122 });
		expect(suffer(game)).toBe(false);
		Object.assign(firstFoe(game), { x: 160, y: 145 });
		expect(suffer(game)).toBe(true);
	});

	test("has foes walk around its end and never through it", () => {
		let game = keeper("shield-wall", { fights: true, at: [{ x: 160, y: 60 }] });
		cast(game, "shield-wall");
		let foe = firstFoe(game);
		let wall = game.magic.field.zones[0]!;
		let crossed: number | null = null;
		run(game, SHIELDS.time - 0.5, {
			until: () => {
				game.hero.safe = 1;
				if (foe.action.kind !== "hunt") foe.action = { kind: "hunt", time: 0 };
				if (foe.y > wall.y) crossed ??= foe.x;
				return crossed !== null;
			},
		});
		expect(crossed).not.toBeNull();
		expect(Math.abs(crossed! - wall.x)).toBeGreaterThan(SHIELDS.half - 2);
	});

	test("shuts nobody in: it ends, sooner under a great foe", () => {
		let left = (["skeleton", "minotaur"] as const).map((species) => {
			let game = keeper("shield-wall", { at: [{ x: 160, y: 60 }], foes: [species] });
			cast(game, "shield-wall");
			let foe = firstFoe(game);
			let time = 0;
			while (game.magic.field.zones.length > 0 && time < 20) {
				let { y } = game.magic.field.zones[0]!;
				Object.assign(foe, { x: 160, y: y - 9 });
				foe.action = { kind: "hunt", time: 0 };
				game.hero.safe = 1;
				Object.assign(game.hero, HERO);
				game.step(NO_CONTROLS);
				time += 1 / 60;
			}
			return time;
		});
		expect(left[0]).toBeLessThan(SHIELDS.time + 0.5);
		expect(left[1]).toBeLessThan(left[0]! - 1);
	});

	test("is longer from level 5, lasts longer from level 10 and stands alone", () => {
		for (let [level, half, time] of [
			[1, SHIELDS.half, SHIELDS.time],
			[5, SHIELDS.longer, SHIELDS.time],
			[10, SHIELDS.longer, SHIELDS.lasting],
		] as const) {
			let game = keeper("shield-wall", { level });
			cast(game, "shield-wall");
			game.magic.rest({ ...game.magicStats, mana: 400 });
			cast(game, "shield-wall");
			expect(game.magic.field.zones).toHaveLength(1);
			let [wall] = game.magic.field.zones;
			expect(Math.abs(wall!.half.x)).toBeCloseTo(half);
			expect(wall!.length).toBe(time);
		}
	});

	test("sends shots back from level 20", () => {
		for (let level of [19, 20]) {
			let game = keeper("shield-wall", { level, at: [{ x: 160, y: 70 }] });
			cast(game, "shield-wall");
			firstFoe(game).life = 1000;
			shoot(game, { x: 160, y: 95 });
			run(game, 1);
			expect(firstFoe(game).life < 1000).toBe(level === 20);
		}
	});
});

describe("Gaze of Medusa", () => {
	test("turns whoever is ahead to stone, who does nothing until it ends", () => {
		let at = [
			{ x: 160, y: 110 },
			{ x: 60, y: 165 },
		];
		let game = keeper("medusa-gaze", { fights: true, foes: ["skeleton", "skeleton"], at });
		for (let foe of game.room.foes) foe.action = { kind: "rest", time: 0, length: 2 };
		cast(game, "medusa-gaze");
		let [ahead, aside] = game.room.foes as [Foe, Foe];
		expect(isStone(ahead)).toBe(true);
		expect(isStone(aside)).toBe(false);
		let { x, y } = ahead;
		run(game, GAZE.time - 0.3);
		expect(ahead).toMatchObject({ x, y, action: { kind: "stagger" } });
		run(game, 1.5);
		expect(isStone(ahead)).toBe(false);
		expect(ahead.action.kind).not.toBe("stagger");
	});

	test("cannot keep a foe of stone", () => {
		let game = keeper("medusa-gaze", { at: [{ x: 160, y: 110 }] });
		cast(game, "medusa-gaze");
		run(game, GAZE.time + 0.2);
		game.magic.rest({ ...game.magicStats, mana: 400 });
		cast(game, "medusa-gaze");
		expect(isStone(firstFoe(game))).toBe(false);
		run(game, GAZE.safe);
		game.magic.rest({ ...game.magicStats, mana: 400 });
		cast(game, "medusa-gaze");
		expect(isStone(firstFoe(game))).toBe(true);
	});

	test("only slows a boss for a moment", () => {
		let game = keeper("medusa-gaze", {
			foes: ["minotaur"],
			at: [{ x: 160, y: 110 }],
		});
		cast(game, "medusa-gaze");
		expect(isStone(firstFoe(game))).toBe(false);
		expect(firstFoe(game).slowed).toBeGreaterThan(0);
		run(game, GAZE.slows + 0.5);
		expect(firstFoe(game).slowed).toBe(0);
	});

	test("makes heavy blows hurt more, and no others", () => {
		let game = keeper("medusa-gaze", { at: [{ x: 160, y: 110 }] });
		let foe = firstFoe(game);
		let [plain, heavy] = [strike(game, foe), strike(game, foe, true)];
		cast(game, "medusa-gaze");
		expect(strike(game, foe)).toBeCloseTo(plain);
		expect(strike(game, foe, true)).toBeCloseTo(heavy * GAZE.heavy);
	});

	test("lasts longer from level 5 and reaches further from level 10", () => {
		let at = [{ x: 160, y: 110 }];
		for (let level of [4, 5]) {
			let game = keeper("medusa-gaze", { level, at });
			cast(game, "medusa-gaze");
			run(game, GAZE.time + 0.3);
			expect(isStone(firstFoe(game))).toBe(level === 5);
		}
		for (let level of [9, 10]) {
			let game = keeper("medusa-gaze", { level });
			Object.assign(game.hero, { x: 160, y: 170 });
			Object.assign(firstFoe(game), { x: 195, y: 48 });
			game.hero.facing = "up";
			cast(game, "medusa-gaze");
			let widest = Math.max(
				...game.magic.field.zones.map(({ radius }) => radius),
				isStone(firstFoe(game)) ? 1 : 0,
			);
			expect(widest).toBe(level === 10 ? 1 : 0);
		}
	});

	test("throws pieces of stone at those near from level 20, once", () => {
		for (let level of [19, 20]) {
			let at = [
				{ x: 160, y: 110 },
				{ x: 190, y: 90 },
			];
			let game = keeper("medusa-gaze", { level, foes: ["skeleton", "skeleton"], at });
			cast(game, "medusa-gaze");
			let [stone, near] = game.room.foes as [Foe, Foe];
			near.life = 1000;
			near.armor.condition = 1;
			strike(game, stone);
			expect(isStruck(near)).toBe(false);
			strike(game, stone, true);
			expect(isStruck(near)).toBe(level === 20);
			let after = [near.life, near.armor.condition];
			strike(game, stone, true);
			expect([near.life, near.armor.condition]).toEqual(after);
		}
	});

	test("leaves them slow from level 35", () => {
		for (let level of [34, 35]) {
			let game = keeper("medusa-gaze", { level, at: [{ x: 160, y: 110 }] });
			cast(game, "medusa-gaze");
			run(game, 10, { until: () => !isStone(firstFoe(game)) });
			expect(firstFoe(game).slowed > 0).toBe(level === 35);
		}
	});
});

describe("the marble warrior", () => {
	test("stands between the nearest foe and the character, wherever it comes from", () => {
		for (let at of [
			{ x: 160, y: 80 },
			{ x: 70, y: 165 },
			{ x: 250, y: 165 },
		]) {
			let game = keeper("barrier", { at: [at] });
			let warrior = join(game, { x: 175, y: 150 });
			run(game, 2);
			let foe = firstFoe(game);
			let [near, whole] = [
				Math.hypot(warrior.x - foe.x, warrior.y - foe.y),
				Math.hypot(HERO.x - foe.x, HERO.y - foe.y),
			];
			let past = Math.hypot(warrior.x - HERO.x, warrior.y - HERO.y);
			expect(near + past - whole).toBeLessThan(4);
			expect(past).toBeGreaterThan(10);
		}
	});

	test("goes out for one blow at a foe that keeps away, and comes back", () => {
		let game = keeper("barrier", { at: [{ x: 160, y: 80 }] });
		let warrior = join(game, { x: 160, y: 142 });
		let { ahead, waits } = warrior.form.stands!;
		run(game, waits - 0.5);
		expect(isStruck(firstFoe(game))).toBe(false);
		run(game, 3, { until: () => isStruck(firstFoe(game)) });
		expect(isStruck(firstFoe(game))).toBe(true);
		run(game, 3);
		expect(HERO.y - warrior.y).toBeLessThan(ahead + 4);
	});

	test("goes to a foe it is sent at", () => {
		let game = keeper("barrier", { at: [{ x: 160, y: 75 }] });
		let warrior = join(game, { x: 160, y: 140 });
		warrior.order = { foe: firstFoe(game), spot: { x: 160, y: 75 }, idle: 0 };
		run(game, 4);
		expect(isStruck(firstFoe(game))).toBe(true);
	});

	test("takes a hit meant for the character from level 5, and then waits", () => {
		for (let level of [4, 5]) {
			let game = keeper("barrier", { at: [{ x: 160, y: 130 }] });
			join(game, { x: 160, y: 150 }, level);
			expect(suffer(game)).toBe(level === 4);
			expect(suffer(game)).toBe(true);
		}
	});

	test("holds more hits from level 10", () => {
		let [plain, tough] = [9, 10].map((level) => {
			let game = keeper("barrier");
			return wholeOfAlly(game, join(game, HERO, level));
		});
		expect(tough).toBeGreaterThan(plain!);
	});

	test("shoves with its blows from level 20", () => {
		let far = [19, 20].map((level) => {
			let game = keeper("barrier", { at: [{ x: 160, y: 122 }] });
			join(game, { x: 160, y: 142 }, level);
			run(game, 2);
			return firstFoe(game).y;
		});
		expect(far[1]).toBeLessThan(far[0]! - 2);
	});

	test("gives back part of a hit on its shield from level 35", () => {
		for (let level of [34, 35]) {
			let game = keeper("barrier", { at: [{ x: 160, y: 122 }] });
			let warrior = join(game, { x: 160, y: 142 }, level);
			warrior.facing = "up";
			let foe = firstFoe(game);
			strikeAlly(game, warrior, { power: 40, direction: { x: 0, y: 1 } }, foe);
			expect(isStruck(foe)).toBe(level === 35);
		}
	});

	test("comes with the spell and follows to another floor", () => {
		let game = keeper("marble-warrior");
		cast(game, "marble-warrior");
		run(game, 1);
		let kept = describeAllies(game);
		game.allies = [];
		restoreAllies(game, kept);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["marble-warrior"]);
	});
});
