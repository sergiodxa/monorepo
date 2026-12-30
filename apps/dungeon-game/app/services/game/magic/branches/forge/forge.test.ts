/**
 * The spells of the forge played with the buttons of the game: what each does at its first level and with
 * each of its effects, and how much more of them somebody with a weapon gets than a mage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../../../test/foes";
import type { Game } from "../../../engine";
import type { Attributes } from "../../../progress";
import type { Foe, Vector, WeaponKind } from "../../../types";
import type { SpellId } from "../../spells";

import { createFight, firstFoe, run } from "../../../../../test/foes";
import { ALLY_EFFECTS } from "../../../allies/balance";
import { describeAllies, restoreAllies } from "../../../allies/company";
import { ALLIES } from "../../../allies/kinds/index";
import { createAlly, powerOfAlly, wholeOfAlly } from "../../../allies/state";
import { HURT } from "../../../balance";
import { NO_CONTROLS } from "../../../engine";
import { plainWeapon } from "../../../gear";
import { strikeFoe, strikeHero } from "../../../strikes";
import { boonOf, isEnchanted } from "../../boons";
import { learnSpell } from "../../progress";
import { SPELLBOOK } from "../../spells";

import { EDGE, FLOATING, PLANTED, RAIN } from "./balance";

/** Where the character of these tests stands, looking up. */
const HERO: Vector = { x: 160, y: 165 };

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at?: ReadonlyArray<Vector>;
	weapon?: WeaponKind;
	floor?: number;
}

/** Somebody with a weapon who knows a spell, in front of foes that take any number of hits. */
function smith(
	spell: SpellId,
	{ at = [], floor = 1, foes = ["skeleton"], level = 1, weapon = "long-sword" }: Setting = {},
): Game {
	let game = createFight(foes, { awake: true, floor });
	game.progress.gear.right = plainWeapon("own", weapon === "staff" ? "wood" : "iron", weapon);
	if (weapon === "bow" || weapon === "staff" || weapon === "hammer") game.progress.gear.left = null;
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = 100;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: 1000 }, at[index]);
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
	}
	return game;
}

/** Says the chant to its end and lets the spell go. */
function cast(game: Game, spell: SpellId): void {
	run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** Strikes a foe with the weapon, and answers the life it took. */
function strike(game: Game, foe: Foe, power = 1000): number {
	let { life } = foe;
	strikeFoe(game, foe, { power, direction: { x: 0, y: -1 } });
	return life - foe.life;
}

/** A blow of a foe on the character, from above. */
function suffer(game: Game, foe: Foe | null = firstFoe(game), power = 5) {
	game.hero.safe = 0;
	let hit = { power, direction: { x: 0, y: 1 } };
	return strikeHero(
		game,
		foe === null ? hit : { ...hit, by: { by: "foe", id: foe.id, species: foe.species } as never },
	);
}

describe("Enchanted edge", () => {
	test("lights the weapon for some seconds, and longer at level 5", () => {
		for (let [level, time] of [
			[1, EDGE.time],
			[5, EDGE.longer],
		] as const) {
			let game = smith("enchanted-edge", { level });
			expect(isEnchanted(game.hero)).toBe(false);
			cast(game, "enchanted-edge");
			expect(isEnchanted(game.hero)).toBe(true);
			run(game, time - 0.3);
			expect(isEnchanted(game.hero)).toBe(true);
			run(game, 0.5);
			expect(isEnchanted(game.hero)).toBe(false);
		}
	});

	test("takes more life with each hit", () => {
		let game = smith("enchanted-edge");
		let foe = firstFoe(game);
		let plain = strike(game, foe);
		cast(game, "enchanted-edge");
		expect(strike(game, foe)).toBeCloseTo(plain + SPELLBOOK["enchanted-edge"].numbers.bite);
	});

	test("goes through an armor that stopped the same hit", () => {
		let game = smith("enchanted-edge");
		let foe = firstFoe(game);
		Object.assign(foe.armor, { protection: 3, condition: 1 });
		let { power } = game.effects;
		let blow = 2.4 / power;
		expect(strike(game, foe, blow)).toBe(0);
		foe.armor.condition = 1;
		cast(game, "enchanted-edge");
		expect(strike(game, foe, blow)).toBeGreaterThan(0);
	});

	test("burns from level 10", () => {
		let burning = [9, 10].map((level) => {
			let game = smith("enchanted-edge", { level });
			cast(game, "enchanted-edge");
			strike(game, firstFoe(game));
			return firstFoe(game).burning > 0;
		});
		expect(burning).toEqual([false, true]);
	});

	test("learns once for each cast that reaches a foe, and nothing without a hit", () => {
		let game = smith("enchanted-edge");
		let [slot] = game.progress.magic.slots;
		let { magic } = game.progress.pending;
		cast(game, "enchanted-edge");
		expect(slot!.uses).toBe(0);
		strike(game, firstFoe(game));
		strike(game, firstFoe(game));
		run(game, 0.05);
		expect(slot!.uses).toBe(1);
		expect(game.progress.pending.magic).toBeGreaterThan(magic);
	});
});

describe("Floating shield", () => {
	test("stops one hit, wherever it comes from, and is spent", () => {
		let game = smith("floating-shield");
		cast(game, "floating-shield");
		let { wounds } = game.hero;
		expect(suffer(game, null)).toBe("blocked");
		expect(game.hero.wounds).toBe(wounds);
		expect(game.hero.safe).toBe(HURT.safe);
		expect(run(game, 0.02)).toContain("deflected");
		expect(boonOf(game.hero, "floating-shield")).toBeNull();
		game.hero.safe = 0;
		expect(suffer(game, null)).toBe("wounded");
	});

	test("two of them turn from level 20", () => {
		let game = smith("floating-shield", { level: 20 });
		cast(game, "floating-shield");
		expect([suffer(game), suffer(game), suffer(game)]).toEqual(["blocked", "blocked", "wounded"]);
	});

	test("lasts longer for whoever keeps hitting", () => {
		let lasts = [false, true].map((isFighting) => {
			let game = smith("floating-shield");
			cast(game, "floating-shield");
			let time = 0;
			while (boonOf(game.hero, "floating-shield") !== null && time < 60) {
				run(game, 0.5);
				if (isFighting && time < 20) strike(game, firstFoe(game));
				time += 0.5;
			}
			return time;
		});
		expect(lasts[0]).toBeCloseTo(FLOATING.time, 0);
		expect(lasts[1]).toBeGreaterThan(FLOATING.time + 10);
	});

	test("shoves from level 5 and strikes back from level 10 whoever hit from close", () => {
		let answers = [1, 5, 10].map((level) => {
			let game = smith("floating-shield", { level, at: [{ x: 160, y: 140 }] });
			let foe = firstFoe(game);
			cast(game, "floating-shield");
			suffer(game, foe);
			let life = 1000 - foe.life;
			run(game, 0.4);
			return { shoved: 140 - foe.y > 4, struck: life > 0 || foe.armor.condition < 1 };
		});
		expect(answers).toEqual([
			{ shoved: false, struck: false },
			{ shoved: true, struck: false },
			{ shoved: true, struck: true },
		]);
	});
});

describe("Rain of swords", () => {
	/** The type of damage of the first sword that reaches a foe. */
	function hurtWith(weapon: WeaponKind) {
		let game = smith("sword-rain", { weapon, at: [{ x: 160, y: 105 }] });
		cast(game, "sword-rain");
		let [first] = game.magic.field.falls;
		return first!.cast.damage;
	}

	test("falls with the type of damage of the weapon held", () => {
		expect((["long-sword", "hammer", "spear", "bow"] as const).map(hurtWith)).toEqual([
			"slash",
			"blunt",
			"pierce",
			"pierce",
		]);
	});

	test("covers an area, and a wider one with more swords later", () => {
		let reached = [1, 20].map((level) => {
			let at = [30, 58].flatMap((far) =>
				Array.from({ length: 8 }, (_, turn) => ({
					x: 160 + Math.cos((turn * Math.PI) / 4) * far,
					y: 105 + Math.sin((turn * Math.PI) / 4) * far * 0.9,
				})),
			);
			let game = smith("sword-rain", { level, foes: at.map(() => "skeleton" as const), at });
			cast(game, "sword-rain");
			let count = game.magic.field.falls.length;
			run(game, RAIN.fall + RAIN.more * RAIN.between + 0.2);
			let hurt = game.room.foes.filter(({ armor, life }) => life < 1000 || armor.condition < 1);
			return { count, hurt: hurt.length };
		});
		expect(reached.map(({ count }) => count)).toEqual([RAIN.count, RAIN.more]);
		expect(reached[0]!.hurt).toBeGreaterThanOrEqual(3);
		expect(reached[1]!.hurt).toBeGreaterThan(reached[0]!.hurt);
	});

	test("sends some of the swords to the foes inside, wherever they stand", () => {
		let at = [
			{ x: 160, y: 105 },
			{ x: 185, y: 95 },
			{ x: 130, y: 90 },
		];
		let game = smith("sword-rain", { foes: at.map(() => "skeleton" as const), at });
		cast(game, "sword-rain");
		let falls = game.magic.field.falls.map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`);
		for (let foe of game.room.foes) {
			expect(falls).toContain(`${Math.round(foe.x)},${Math.round(foe.y)}`);
		}
	});

	test("leaves swords in the floor from level 35, which cut for a while", () => {
		for (let level of [34, 35]) {
			let game = smith("sword-rain", { level, at: [{ x: 160, y: 105 }] });
			cast(game, "sword-rain");
			run(game, RAIN.fall + RAIN.more * RAIN.between + 0.1);
			let planted = game.magic.field.zones.filter(({ kind }) => kind === "planted");
			expect(planted.length > 0).toBe(level === 35);
			if (level === 34) continue;
			let { life } = firstFoe(game);
			run(game, PLANTED.every * 2);
			expect(firstFoe(game).life).toBeLessThan(life);
			run(game, PLANTED.time);
			expect(game.magic.field.zones).toEqual([]);
		}
	});
});

describe("Living armor", () => {
	/** A fight with the armor already standing beside the character. */
	function guarded(level: number): Game {
		let game = smith("living-armor", { level, at: [{ x: 160, y: 60 }] });
		let ally = createAlly("living-armor", { x: 180, y: 150 }, { level });
		ally.action = { kind: "free", time: 0 };
		game.allies.push(ally);
		return game;
	}

	test("takes a blow meant for the character from level 10, once in a while", () => {
		let results = [9, 10].map((level) => suffer(guarded(level)));
		expect(results).toEqual(["wounded", "blocked"]);

		let game = guarded(10);
		let [ally] = game.allies;
		suffer(game);
		expect(run(game, 0.02)).toContain("covered");
		expect(ally!.life).toBeLessThan(1);
		expect(ally!.y).toBeLessThan(HERO.y);
		expect(suffer(game)).toBe("wounded");
		ally!.covers = 0;
		Object.assign(ally!, { safe: 0, x: HERO.x + ALLY_EFFECTS.cover.near + 20, y: HERO.y });
		expect(suffer(game)).toBe("wounded");
	});

	test("stays with the character in a game that is opened again", () => {
		let again = createFight([]);
		learnSpell(again.progress.magic, ALLIES["living-armor"].spell);
		restoreAllies(again, describeAllies(guarded(10)));
		expect(again.allies).toMatchObject([{ kind: "living-armor", covers: 0, level: 10 }]);
	});
});

describe("who gets the most of it", () => {
	/** What the armor is worth to somebody trained in one attribute, with something in the hands. */
	function worthWith(weapon: WeaponKind, trained: Partial<Attributes>) {
		let game = smith("living-armor", { level: 10, weapon });
		Object.assign(game.progress.attributes, trained);
		let ally = createAlly("living-armor", HERO, { level: 10 });
		return { power: powerOfAlly(game, ally), life: wholeOfAlly(game, ally) };
	}

	test("a trained weapon lends its strength, an equally trained staff less of it, and magic nothing", () => {
		let sword = worthWith("long-sword", { strength: 400 });
		let staff = worthWith("staff", { magic: 400 });
		expect(sword.power).toBeGreaterThan(staff.power);
		expect(sword.life).toBeGreaterThan(staff.life);
		expect(worthWith("long-sword", { strength: 400, magic: 400 })).toEqual(sword);
	});
});
