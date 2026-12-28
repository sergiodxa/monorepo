/**
 * The spells of the body played with the buttons of the game: what each does at its first level and with each of its
 * effects, what whoever fights with their fists gets more of, and how Castor pairs up with the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../../../test/foes";
import type { Ally } from "../../../allies/state";
import type { Game } from "../../../engine";
import type { Foe, Vector, WeaponKind } from "../../../types";
import type { SpellId } from "../../spells";

import { createFight, firstFoe, run } from "../../../../../test/foes";
import { joinAlly, keepStill } from "../../../../../test/pack";
import { ALLY_EFFECTS } from "../../../allies/balance";
import { ALLIES } from "../../../allies/kinds/index";
import { COMBO } from "../../../balance";
import { NO_CONTROLS } from "../../../engine";
import { plainWeapon } from "../../../gear";
import { strikeFoe, strikeHero } from "../../../strikes";
import { boonOf } from "../../boons";
import { SPELLBOOK } from "../../spells";

import { FRENZY, JAB, SKIN } from "./balance";

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at?: ReadonlyArray<Vector>;
	/** The weapon in the hands; bare hands without one. */
	weapon?: WeaponKind | null;
}

/** Somebody who knows a spell, in front of foes that take any number of hits. */
function boxer(
	spell: SpellId,
	{ at = [], foes = ["skeleton"], level = 1, weapon = null }: Setting = {},
): Game {
	let game = createFight(foes, { awake: true });
	let { gear, magic } = game.progress;
	gear.right = weapon === null ? null : plainWeapon("own", "iron", weapon);
	gear.left = null;
	magic.slots[0] = { spell, level, uses: 0 };
	game.progress.attributes.magic = 100;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: 1000 }, at[index]);
		foe.armor.protection = 0;
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
	}
	return game;
}

/** Says the chant to its end and lets the spell go. */
function cast(game: Game, spell: SpellId): void {
	run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** The life a foe has lost. */
function lost({ life }: Foe): number {
	return 1000 - life;
}

/** A blow of a foe on the character, from above. */
function suffer(game: Game, power: number, foe: Foe = firstFoe(game)) {
	game.hero.safe = 0;
	let by = { by: "foe", id: foe.id, species: foe.species } as never;
	return strikeHero(game, { power, direction: { x: 0, y: 1 }, by });
}

describe("Far Fist", () => {
	/** A foe across the room, further than any weapon but a bow reaches. */
	const FAR = { x: 160, y: 60 };

	test("reaches a foe across the room", () => {
		let game = boxer("far-fist", { at: [FAR] });
		cast(game, "far-fist");
		expect(game.magic.field.bolts).toHaveLength(1);
		run(game, 0.6);
		expect(lost(firstFoe(game))).toBeGreaterThan(0);
	});

	test("does blunt damage, whatever the weapon", () => {
		for (let weapon of [null, "long-sword", "spear"] as const) {
			let game = boxer("far-fist", { at: [FAR], weapon });
			cast(game, "far-fist");
			expect(game.magic.field.bolts[0]!.cast.damage).toBeUndefined();
		}
		expect(SPELLBOOK["far-fist"].damage).toBe("blunt");
	});

	test("is as strong as the weapon, and stronger with the fists", () => {
		let powerWith = (weapon: WeaponKind | null) => {
			let game = boxer("far-fist", { at: [FAR], weapon });
			let { arms } = game.magicStats;
			cast(game, "far-fist");
			return game.magic.field.bolts[0]!.cast.power / arms!.power;
		};
		expect(powerWith("cestus")).toBeCloseTo(powerWith("long-sword") * 1.2);
		expect(powerWith(null)).toBeCloseTo(powerWith("cestus"));
	});

	test("goes on with the combo, and hits harder with one", () => {
		let after = [0, COMBO.limit].map((hits) => {
			let game = boxer("far-fist", { at: [FAR] });
			game.hero.combo = { hits, time: 5 };
			cast(game, "far-fist");
			let { armor } = firstFoe(game);
			Object.assign(armor, { protection: 100, condition: 1 });
			run(game, 0.6);
			return { hits: game.hero.combo.hits, worn: 1 - armor.condition };
		});
		expect(after.map(({ hits }) => hits)).toEqual([1, COMBO.limit + 1]);
		expect(after[1]!.worn).toBeGreaterThan(after[0]!.worn);
	});

	test("pushes further from level 5", () => {
		let [plain, strong] = [4, 5].map((level) => {
			let game = boxer("far-fist", { at: [{ x: 160, y: 110 }], level });
			cast(game, "far-fist");
			run(game, 1);
			return 110 - firstFoe(game).y;
		});
		expect(strong!).toBeGreaterThan(plain! + 5);
	});

	test("is a one-two from level 10, whose second fist hits the same foe for less", () => {
		let blows = [9, 10].map((level) => {
			let game = boxer("far-fist", { at: [FAR], level });
			cast(game, "far-fist");
			let [first] = game.magic.field.bolts;
			run(game, JAB.after + 0.02);
			let second = game.magic.field.bolts.find((bolt) => bolt !== first);
			run(game, 1);
			expect(game.magic.field.zones).toEqual([]);
			let share = second === undefined ? 0 : second.cast.power / first!.cast.power;
			return { hits: game.hero.combo.hits, share };
		});
		expect(blows[0]).toEqual({ hits: 1, share: 0 });
		expect(blows[1]!.hits).toBe(2);
		expect(blows[1]!.share).toBeCloseTo(JAB.share);
	});
});

describe("Hard Skin", () => {
	test("lasts some seconds, and longer from level 5", () => {
		for (let [level, time] of [
			[1, SKIN.time],
			[5, SKIN.longer],
		] as const) {
			let game = boxer("hard-skin", { level });
			cast(game, "hard-skin");
			run(game, time - 0.3);
			expect(boonOf(game.hero, "hard-skin")).not.toBeNull();
			run(game, 0.5);
			expect(boonOf(game.hero, "hard-skin")).toBeNull();
		}
	});

	test("has the armor stop a hit that would have gone through", () => {
		let game = boxer("hard-skin");
		let limit = game.hero.armor.protection * game.hero.armor.condition;
		expect(suffer(game, limit * 1.4)).toBe("wounded");
		let hard = boxer("hard-skin");
		cast(hard, "hard-skin");
		expect(suffer(hard, limit * 1.4)).toBe("stopped");
		expect(run(hard, 0.02)).toContain("hardened");
	});

	test("keeps the character going through any hit", () => {
		for (let isHard of [false, true]) {
			let game = boxer("hard-skin");
			if (isHard) cast(game, "hard-skin");
			game.hero.combo = { hits: 3, time: 5 };
			run(game, 0.05, { controls: { right: true } });
			expect(game.hero.action.kind).toBe("swing");
			expect(suffer(game, 100)).toBe("wounded");
			expect(game.hero.action.kind).toBe(isHard ? "swing" : "stagger");
			expect(game.hero.combo.hits).toBe(isHard ? 3 : 0);
			expect(game.hero.wounds).toBe(1);
		}
	});

	test("leaves a hit able to cut short a way out of the dungeon", () => {
		let game = boxer("hard-skin");
		cast(game, "hard-skin");
		game.hero.action = { kind: "recall", time: 0 };
		suffer(game, 100);
		expect(game.hero.action.kind).toBe("stagger");
	});

	test("gives stamina back with each hit from level 10", () => {
		let gained = [9, 10].map((level) => {
			let game = boxer("hard-skin", { level });
			cast(game, "hard-skin");
			game.hero.stamina = 20;
			suffer(game, 0.1);
			return game.hero.stamina - 20;
		});
		expect(gained).toEqual([0, SKIN.stamina]);
	});

	test("stuns whoever hits from close from level 20, once in a while", () => {
		let stunned = [19, 20].map((level) => {
			let game = boxer("hard-skin", { at: [{ x: 160, y: 140 }], level });
			let foe = firstFoe(game);
			cast(game, "hard-skin");
			let hitAgain = () => {
				foe.action = { kind: "hunt", time: 0 };
				suffer(game, 0.1);
				return foe.action.kind;
			};
			let first = hitAgain();
			let second = hitAgain();
			run(game, SKIN.again + 0.1);
			Object.assign(foe, { x: 160, y: 140 });
			return [first, second, hitAgain()];
		});
		expect(stunned).toEqual([
			["hunt", "hunt", "hunt"],
			["stagger", "hunt", "stagger"],
		]);
	});

	test("learns once for each cast that is hit", () => {
		let game = boxer("hard-skin");
		let [slot] = game.progress.magic.slots;
		cast(game, "hard-skin");
		expect(slot!.uses).toBe(0);
		suffer(game, 0.1);
		suffer(game, 0.1);
		run(game, 0.05);
		expect(slot!.uses).toBe(1);
	});
});

describe("Frenzy", () => {
	/** The blows somebody gives in some seconds of pressing the button, and the stamina they spend. */
	function blows(
		weapon: WeaponKind | null,
		isFrenzied: boolean,
	): { spent: number; swings: number } {
		let game = boxer("frenzy", { at: [{ x: 160, y: 147 }], weapon });
		keepStill(game);
		if (isFrenzied) cast(game, "frenzy");
		let { swings } = game;
		game.hero.stamina = game.effects.stamina;
		run(game, 0.05, { controls: { right: true } });
		let spent = game.effects.stamina - game.hero.stamina;
		for (let time = 0; time < 3; time += 0.1) {
			game.hero.stamina = game.effects.stamina;
			run(game, 0.05, { controls: { right: true } });
			run(game, 0.05);
		}
		return { spent, swings: game.swings - swings };
	}

	test("gives faster blows for less stamina, and faster still with the fists", () => {
		let sword = [false, true].map((isFrenzied) => blows("long-sword", isFrenzied));
		let fists = [false, true].map((isFrenzied) => blows(null, isFrenzied));
		expect(sword[1]!.swings).toBeGreaterThan(sword[0]!.swings);
		expect(fists[1]!.swings).toBeGreaterThan(fists[0]!.swings);
		expect(sword[1]!.spent).toBeCloseTo(sword[0]!.spent * FRENZY.cost);
		expect(FRENZY.boxing).toBeGreaterThan(FRENZY.pace);
	});

	test("leaves a bow as it was", () => {
		let draws = [false, true].map((isFrenzied) => {
			let game = boxer("frenzy", { weapon: "bow" });
			if (isFrenzied) cast(game, "frenzy");
			run(game, 0.3, { controls: { right: true } });
			return game.hero.action.kind === "charge" ? game.hero.action.time : null;
		});
		expect(draws[1]).toBeCloseTo(draws[0]!);
	});

	/** What the last blow of a chain does to a foe in front and to another one behind it. */
	function finish(level: number) {
		let at = [
			{ x: 160, y: 147 },
			{ x: 160, y: 125 },
		];
		let game = boxer("frenzy", { at, foes: ["skeleton", "skeleton"], level });
		cast(game, "frenzy");
		for (let foe of game.room.foes) foe.action = { kind: "hunt", time: 0 };
		game.hero.action = {
			kind: "swing",
			time: 0,
			step: 9,
			struck: new Set(),
			hand: "right",
			weapon: "fists",
			isHeavy: false,
		};
		strikeFoe(game, firstFoe(game), { power: 1, direction: { x: 0, y: -1 }, swing: 7 });
		let [near, behind] = game.room.foes as [Foe, Foe];
		return {
			held: near.action.kind === "stagger" ? near.action.length : 0,
			shaken: lost(behind) > 0,
		};
	}

	test("stuns with the last blow of a chain from level 10, and shakes all around from level 35", () => {
		let { stun = 0 } = SPELLBOOK.frenzy;
		expect(finish(9).held).toBeLessThan(stun);
		expect(finish(10).held).toBeGreaterThanOrEqual(stun);
		expect(finish(34).shaken).toBe(false);
		expect(finish(35).shaken).toBe(true);
	});

	test("reaches further from level 20", () => {
		let reached = [19, 20].map((level) => {
			let game = boxer("frenzy", { at: [{ x: 160, y: 60 }], level, weapon: "long-sword" });
			cast(game, "frenzy");
			let foe = firstFoe(game);
			let reach = 26 * 1.15;
			Object.assign(foe, { x: 160, y: 165 - reach - 4 });
			run(game, 0.05, { controls: { right: true } });
			for (let time = 0; time < 0.4; time += 0.05) {
				Object.assign(foe, { x: game.hero.x, y: game.hero.y - reach - 4 });
				run(game, 0.05);
			}
			return lost(foe) > 0;
		});
		expect(reached).toEqual([false, true]);
	});
});

describe("Castor", () => {
	/** Castor between two foes that never fall, the second one a little further from him. */
	function pair(level: number): { ally: Ally; far: Foe; game: Game; near: Foe } {
		let at = [
			{ x: 130, y: 100 },
			{ x: 210, y: 100 },
		];
		let game = boxer("castor", { at, foes: ["skeleton", "skeleton"], level });
		keepStill(game);
		let ally = joinAlly(game, "castor", { x: 160, y: 120 }, level);
		let [near, far] = game.room.foes as [Foe, Foe];
		return { ally, far, game, near };
	}

	/** Strikes a foe as the character. */
	function hit(game: Game, foe: Foe): void {
		strikeFoe(game, foe, { power: 0.01, direction: { x: 0, y: -1 } });
	}

	test("goes for the nearest foe, or for the one the character hits", () => {
		let { ally, far, game, near } = pair(1);
		run(game, 0.05);
		expect(ally.target).toBe(near);
		let paired = pair(1);
		hit(paired.game, paired.far);
		run(paired.game, 0.05);
		expect(paired.ally.target).toBe(paired.far);
		expect(far).not.toBe(near);
	});

	test("hits harder on the foe the character hits", () => {
		let worn = [false, true].map((isPaired) => {
			let { ally, game, near } = pair(1);
			if (isPaired) hit(game, near);
			Object.assign(near.armor, { protection: 100, condition: 1 });
			run(game, 6, { until: () => ally.met.has(near) });
			return 1 - near.armor.condition;
		});
		expect(worn[1]!).toBeGreaterThan(worn[0]! * 1.2);
	});

	test("runs to the foe the character hits from level 10", () => {
		let gone = [9, 10].map((level) => {
			let { ally, far, game } = pair(level);
			hit(game, far);
			let from = ally.x;
			run(game, 0.2);
			return ally.x - from;
		});
		expect(gone[1]!).toBeGreaterThan(gone[0]! * 1.6);
	});

	test("gives two blows in a row from level 35", () => {
		let counts = [34, 35].map((level) => {
			let { ally, game } = pair(level);
			let events = run(game, 6, { until: () => ally.action.kind === "rest" });
			return events.filter((kind) => kind === "ally-swing").length;
		});
		expect(counts).toEqual([1, 2]);
		expect(ALLIES.castor.windup * ALLY_EFFECTS.again.windup).toBeGreaterThan(0.1);
	});
});
