/**
 * The spells of war played with the buttons of the game: what each does at its first level and with each of its
 * effects, how a frightened foe behaves until it comes back, and what a standard does for everybody near it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../../../test/foes";
import type { Ally } from "../../../allies/state";
import type { Game } from "../../../engine";
import type { Foe, Vector } from "../../../types";
import type { SpellEffect, SpellId } from "../../spells";

import { createFight, firstFoe, run } from "../../../../../test/foes";
import { describeAllies, restoreAllies } from "../../../allies/company";
import { wither } from "../../../allies/hits";
import { createAlly } from "../../../allies/state";
import { NO_CONTROLS } from "../../../engine";
import { isAfraid, scare } from "../../../foes/fear";
import { strikeFoe, strikeHero } from "../../../strikes";
import { SPELLBOOK } from "../../spells";

import { BANNER, CRY, TERROR } from "./balance";
import { rallyAt } from "./fight";

/** A terror that has learned nothing, and one that lasts longer. */
const EFFECTS: ReadonlySet<SpellEffect> = new Set<SpellEffect>();
const ENDURES: ReadonlySet<SpellEffect> = new Set(["endure"] as const);

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at?: ReadonlyArray<Vector>;
	/** Whether the foes fight instead of standing there. */
	fights?: boolean;
}

/** Somebody who knows a spell of war, in front of foes that take any number of hits. */
function warrior(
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

/** Strikes a foe with the weapon, and answers the life it took. */
function strike(game: Game, foe: Foe, swing?: number): number {
	let { life } = foe;
	let hit = { power: 1000, direction: { x: 0, y: -1 } };
	strikeFoe(game, foe, swing === undefined ? hit : { ...hit, swing });
	return life - foe.life;
}

/** Somebody the character called, ready to fight at a place. */
function join(game: Game, kind: Ally["kind"], at: Vector, level = 1): Ally {
	let ally = createAlly(kind, at, { level });
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return ally;
}

/** How far a foe is from the character. */
function gapOf({ hero }: Game, foe: Vector): number {
	return Math.hypot(foe.x - hero.x, foe.y - hero.y);
}

describe("Battle cry", () => {
	test("hurts and shoves whoever is close to every side, further at level 5", () => {
		let shoved = [1, 5].map((level) => {
			let at = [
				{ x: 160, y: 140 },
				{ x: 185, y: 165 },
			];
			let game = warrior("battle-cry", { level, foes: ["skeleton", "skeleton"], at });
			cast(game, "battle-cry");
			run(game, 0.5);
			let [ahead, beside] = game.room.foes as [Foe, Foe];
			expect(ahead.y).toBeLessThan(137);
			return beside.x - 185;
		});
		expect(shoved[0]).toBeGreaterThan(3);
		expect(shoved[1]).toBeGreaterThan(shoved[0]!);
	});

	test("makes some blows stronger, and more from level 10", () => {
		for (let [level, blows] of [
			[1, CRY.blows],
			[10, CRY.more],
		] as const) {
			let game = warrior("battle-cry", { level });
			let foe = firstFoe(game);
			let plain = strike(game, foe);
			cast(game, "battle-cry");
			for (let blow = 0; blow < blows; blow++) {
				expect(strike(game, foe)).toBeCloseTo(plain + CRY.bite);
				run(game, 0.05);
			}
			expect(strike(game, foe)).toBeCloseTo(plain);
		}
	});

	test("takes a swing that reaches several foes as one blow", () => {
		let at = [
			{ x: 150, y: 80 },
			{ x: 170, y: 80 },
		];
		let game = warrior("battle-cry", { foes: ["skeleton", "skeleton"], at });
		cast(game, "battle-cry");
		for (let swing = 1; swing <= CRY.blows; swing++) {
			for (let foe of game.room.foes) expect(strike(game, foe, swing)).toBeCloseTo(1 + CRY.bite);
		}
		expect(strike(game, firstFoe(game), CRY.blows + 1)).toBeCloseTo(1);
	});

	test("takes force from what hits the character until its last blow is spent", () => {
		let suffer = (game: Game) => {
			let { condition, protection } = game.hero.armor;
			game.hero.safe = 0;
			return strikeHero(game, { power: protection * condition * 1.3, direction: { x: 0, y: 1 } });
		};
		let game = warrior("battle-cry");
		cast(game, "battle-cry");
		expect(suffer(game)).toBe("stopped");
		run(game, CRY.time);
		expect(suffer(game)).toBe("wounded");
	});

	test("ends by itself when no blow comes", () => {
		let game = warrior("battle-cry");
		cast(game, "battle-cry");
		run(game, CRY.time + 0.1);
		expect(strike(game, firstFoe(game))).toBeCloseTo(1);
	});

	test("learns once, by whoever it shoves or by the first blow", () => {
		for (let y of [140, 60]) {
			let game = warrior("battle-cry", { at: [{ x: 160, y }] });
			cast(game, "battle-cry");
			strike(game, firstFoe(game));
			strike(game, firstFoe(game));
			run(game, 0.05);
			expect(game.progress.magic.slots[0]!.uses).toBe(1);
		}
	});
});

describe("Banner", () => {
	test("raises the hits of the character near it, and nothing further away", () => {
		let game = warrior("banner");
		let foe = firstFoe(game);
		let plain = strike(game, foe);
		cast(game, "banner");
		expect(strike(game, foe)).toBeGreaterThan(plain * 1.2);
		game.hero.x += BANNER.radius + 10;
		expect(strike(game, foe)).toBeCloseTo(plain);
	});

	test("raises everybody on the side of the character", () => {
		let game = warrior("banner");
		let near = join(game, "warrior", { x: 150, y: 140 });
		let far = join(game, "warrior", { x: 40, y: 60 });
		cast(game, "banner");
		expect(rallyAt(game, near)).toBeGreaterThan(1.2);
		expect(rallyAt(game, far)).toBe(1);
	});

	test("reaches further at level 5 and stays longer at level 10", () => {
		let zones = [1, 5, 10].map((level) => {
			let game = warrior("banner", { level });
			cast(game, "banner");
			let { length, radius } = game.magic.field.zones[0]!;
			return [radius, length];
		});
		expect(zones).toEqual([
			[BANNER.radius, BANNER.time],
			[BANNER.wider, BANNER.time],
			[BANNER.wider, BANNER.longer],
		]);
	});

	test("gives stamina back near it from level 20", () => {
		let stamina = [19, 20].map((level) => {
			let game = warrior("banner", { level });
			cast(game, "banner");
			game.hero.stamina = 10;
			run(game, 0.5);
			return game.hero.stamina;
		});
		expect(stamina[1]! - stamina[0]!).toBeCloseTo(BANNER.stamina * 0.5, 0);
	});

	test("stands alone: a second one takes the place of the first", () => {
		let game = warrior("banner");
		cast(game, "banner");
		game.magic.field.zones[0]!.length = 100;
		run(game, SPELLBOOK.banner.numbers.cooldown.from);
		cast(game, "banner");
		let banners = game.magic.field.zones.filter(({ kind }) => kind === "banner");
		expect(banners.map(({ length }) => length)).toEqual([BANNER.time]);
	});
});

describe("Terror", () => {
	test("sends the foes of a place running, who do not attack until it ends", () => {
		let at = [
			{ x: 150, y: 100 },
			{ x: 175, y: 100 },
		];
		let game = warrior("terror", { foes: ["skeleton", "goblin"], at, fights: true });
		for (let foe of game.room.foes) scare(foe, { effects: EFFECTS });
		let before = game.room.foes.map((foe) => gapOf(game, foe));
		let kinds = new Set<string>();
		run(game, TERROR.time - 0.1, {
			until: () => {
				for (let foe of game.room.foes) kinds.add(foe.action.kind);
				return false;
			},
		});
		expect([...kinds]).toEqual(["hunt"]);
		expect(game.hero.wounds).toBe(0);
		for (let [index, foe] of game.room.foes.entries()) {
			expect(gapOf(game, foe)).toBeGreaterThan(before[index]! + 15);
		}
		run(game, 0.2);
		expect(game.room.foes.some(isAfraid)).toBe(false);
	});

	test("reaches only the foes of its area, wider at level 10", () => {
		let reached = [1, 10].map((level) => {
			let at = [
				{ x: 160, y: 100 },
				{ x: 160 + TERROR.radius + 9, y: 100 },
				{ x: 50, y: 60 },
			];
			let game = warrior("terror", { foes: ["skeleton", "skeleton", "skeleton"], at, level });
			cast(game, "terror");
			return game.room.foes.map(isAfraid);
		});
		expect(reached).toEqual([
			[true, false, false],
			[true, true, false],
		]);
	});

	test("lasts longer at level 5", () => {
		let left = [1, 5].map((level) => {
			let game = warrior("terror", { at: [{ x: 160, y: 100 }], level });
			cast(game, "terror");
			return firstFoe(game).mind!.afraid!.left;
		});
		expect(left[0]).toBeCloseTo(TERROR.time, 0);
		expect(left[1]! - left[0]!).toBeCloseTo(TERROR.longer - TERROR.time, 1);
	});

	test("cuts short an attack that was on its way", () => {
		let game = warrior("terror", { at: [{ x: 160, y: 140 }], fights: true });
		let foe = firstFoe(game);
		run(game, 4, { until: () => foe.action.kind === "windup" });
		expect(foe.action.kind).toBe("windup");
		scare(foe, { effects: EFFECTS });
		game.step(NO_CONTROLS);
		expect(foe.action.kind).toBe("hunt");
	});

	test("keeps every foe in the room and moving around what is in the way, and lets it come back", () => {
		for (let at of [
			{ x: 24, y: 56 },
			{ x: 296, y: 60 },
			{ x: 120, y: 112 },
			{ x: 200, y: 150 },
		]) {
			let game = warrior("terror", { at: [at], fights: true });
			let foe = firstFoe(game);
			for (let again = 0; again < 3; again++) {
				scare(foe, { effects: ENDURES });
				run(game, TERROR.longer + 0.1);
				expect(foe.x).toBeGreaterThan(16);
				expect(foe.x).toBeLessThan(304);
				expect(foe.y).toBeGreaterThan(48);
				expect(foe.y).toBeLessThan(176);
				expect(isAfraid(foe)).toBe(false);
			}
			run(game, 12, { until: () => foe.action.kind === "windup" });
			expect(foe.action.kind).toBe("windup");
		}
	});

	test("only stops a boss for a moment, and not again until later", () => {
		let game = warrior("terror", {
			foes: [{ species: "minotaur" as never }],
			at: [{ x: 160, y: 90 }],
			fights: true,
		});
		let boss = firstFoe(game);
		boss.action = { kind: "hunt", time: 0 };
		scare(boss, { effects: EFFECTS });
		expect(isAfraid(boss)).toBe(false);
		expect(boss.action.kind).toBe("rest");
		boss.action = { kind: "hunt", time: 0 };
		scare(boss, { effects: EFFECTS });
		expect(boss.action.kind).toBe("hunt");
	});

	test("leaves armor open from level 20", () => {
		let worn = [19, 20].map((level) => {
			let game = warrior("terror", { at: [{ x: 160, y: 100 }], level });
			cast(game, "terror");
			let foe = firstFoe(game);
			Object.assign(foe.armor, { protection: 3, condition: 1 });
			let { life } = foe;
			strikeFoe(game, foe, { power: 2.4 / game.effects.power, direction: { x: 0, y: -1 } });
			return life - foe.life;
		});
		expect(worn[0]).toBe(0);
		expect(worn[1]).toBeGreaterThan(0);
	});

	test("passes from one foe to those near it from level 35, and goes no further", () => {
		for (let level of [34, 35]) {
			let at = [
				{ x: 160, y: 100 },
				{ x: 60, y: 60 },
				{ x: 60 + TERROR.near - 4, y: 60 },
				{ x: 60 + TERROR.near * 2 - 6, y: 60 },
			];
			let foes = at.map(() => "skeleton" as const);
			let game = warrior("terror", { at, foes, level });
			cast(game, "terror");
			let [first, second, third, fourth] = game.room.foes as [Foe, Foe, Foe, Foe];
			second.mind!.afraid = { ...first.mind!.afraid! };
			game.step(NO_CONTROLS);
			game.step(NO_CONTROLS);
			expect(isAfraid(third)).toBe(level === 35);
			expect(isAfraid(fourth)).toBe(false);
		}
	});
});

describe("Standard-bearer", () => {
	test("raises everybody near, with a banner in the floor on top", () => {
		let game = warrior("banner");
		join(game, "standard-bearer", { x: 150, y: 150 });
		let carried = rallyAt(game, game.hero);
		expect(carried).toBeGreaterThan(1.1);
		cast(game, "banner");
		expect(rallyAt(game, game.hero)).toBeGreaterThan(carried + 0.1);
	});

	test("counts two of them as one", () => {
		let game = warrior("banner");
		join(game, "standard-bearer", { x: 150, y: 150 });
		let one = rallyAt(game, game.hero);
		join(game, "standard-bearer", { x: 170, y: 150 });
		expect(rallyAt(game, game.hero)).toBe(one);
	});

	test("gives life back to the others while the fight goes on, and none to themselves", () => {
		let game = warrior("banner");
		let bearer = join(game, "standard-bearer", { x: 150, y: 150 });
		let friend = join(game, "warrior", { x: 170, y: 150 });
		bearer.life = friend.life = 0.5;
		run(game, 2);
		let { mends } = bearer.form.rallies!;
		expect(friend.life).toBeCloseTo(0.5 + mends * 2, 1);
		expect(bearer.life).toBeLessThanOrEqual(0.5);
	});

	test("treats one wound of the character who stays near, once on each floor", () => {
		let game = warrior("banner");
		let bearer = join(game, "standard-bearer", { x: 150, y: 150 });
		game.hero.wounds = 2;
		let { treats } = bearer.form.rallies!;
		expect(run(game, treats - 0.5)).not.toContain("tended");
		expect(game.hero.wounds).toBe(2);
		expect(run(game, 1)).toContain("tended");
		expect(game.hero.wounds).toBe(1);
		run(game, treats + 1);
		expect(game.hero.wounds).toBe(1);
	});

	test("reaches further at level 10", () => {
		let near = [1, 10].map((level) => {
			let game = warrior("banner");
			let bearer = join(game, "standard-bearer", { x: 60, y: 70 }, level);
			let { radius } = bearer.form.rallies!;
			return rallyAt(game, { x: 60 + radius + 10, y: 70 }) > 1;
		});
		expect(near).toEqual([false, true]);
	});

	test("leaves the standard in the floor where they fall from level 35, for a while", () => {
		for (let level of [34, 35]) {
			let game = warrior("banner");
			let bearer = join(game, "standard-bearer", { x: 150, y: 150 }, level);
			let { stays } = bearer.form.rallies!;
			wither(game, bearer, 1);
			run(game, 0.1);
			expect(game.allies).toHaveLength(0);
			expect(rallyAt(game, game.hero) > 1).toBe(level === 35);
			run(game, stays);
			expect(rallyAt(game, game.hero)).toBe(1);
		}
	});

	test("comes with the spell, strikes little and follows to another floor", () => {
		let game = warrior("standard-bearer", { at: [{ x: 160, y: 120 }] });
		cast(game, "standard-bearer");
		expect(game.allies.map(({ kind }) => kind)).toEqual(["standard-bearer"]);
		run(game, 10);
		expect(firstFoe(game).life).toBeLessThan(1000);
		let kept = describeAllies(game);
		game.allies = [];
		restoreAllies(game, kept);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["standard-bearer"]);
	});
});
