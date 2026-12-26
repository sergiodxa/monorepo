/**
 * What is saved of the magic: its default for a playthrough from before it, learning, forgetting,
 * training, the gods' first spell, and the numbers of every spell from its first level to past its last.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { describe, expect, test } from "vitest";

import { SLOTS } from "./balance";
import {
	forgetSpell,
	giveFirstSpells,
	knownSpell,
	learnSpell,
	MAGIC_SCHEMA,
	magicStatsOf,
	noMagic,
	practice,
	swapSpells,
	usesFor,
} from "./progress";
import { effectsAt, lastLevelOf, nextImprovement, SPELLBOOK, SPELLS, statsAt } from "./spells";

describe("the save", () => {
	test("a playthrough from before magic opens without spells", async () => {
		let schema = s.object({ magic: s.defaulted(MAGIC_SCHEMA, noMagic) });
		let read = await validate({}, schema);

		expect(isFailure(read)).toBe(false);
		expect(read).toMatchObject({ data: { magic: { slots: [null, null, null], gifted: false } } });
	});

	test("a playthrough from before chests were counted keeps its spells, with no book found yet", async () => {
		let { chests: _, ...before } = noMagic();
		before.slots[0] = { spell: "gust", level: 7, uses: 2 };
		let read = await validate(before as unknown as Record<string, unknown>, MAGIC_SCHEMA);

		expect(read).toMatchObject({ data: { ...before, chests: { dry: 0, found: [] } } });
	});

	test("trained spells come back as they were", async () => {
		let magic = noMagic();
		learnSpell(magic, "storm");
		magic.slots[0]!.level = 12;
		let read = await validate(
			structuredClone({ ...magic }) as unknown as Record<string, unknown>,
			MAGIC_SCHEMA,
		);

		expect(read).toMatchObject({ data: magic });
	});

	test.each([
		{ slots: [null], gifted: false },
		{ slots: [{ spell: "frogs", level: 1, uses: 0 }, null, null], gifted: false },
		{ slots: [{ spell: "spark", level: 0, uses: 0 }, null, null], gifted: false },
	])("refuses what no playthrough can hold: %j", async (stored) => {
		expect(isFailure(await validate(stored, MAGIC_SCHEMA))).toBe(true);
	});
});

describe("grimoires", () => {
	test("teach up to three spells, each one once", () => {
		let magic = noMagic();

		expect(learnSpell(magic, "spark")).toBe("learned");
		expect(learnSpell(magic, "spark")).toBe("known");
		expect(learnSpell(magic, "shard")).toBe("learned");
		expect(learnSpell(magic, "storm")).toBe("learned");
		expect(learnSpell(magic, "meteor")).toBe("full");
		expect(magic.slots).toHaveLength(SLOTS);
	});

	test("forgetting loses the progress, and learning it again starts from level 1", () => {
		let magic = noMagic();
		learnSpell(magic, "spark");
		Object.assign(magic.slots[0]!, { level: 9, uses: 3 });

		expect(forgetSpell(magic, 0)).toBe("spark");
		expect(forgetSpell(magic, 0)).toBeNull();
		learnSpell(magic, "spark");
		expect(knownSpell(magic, "spark")).toEqual({ spell: "spark", level: 1, uses: 0 });
	});

	test("two spells can trade buttons, and one can move to a free button", () => {
		let magic = noMagic();
		learnSpell(magic, "spark");
		swapSpells(magic, 0, 2);

		expect(magic.slots.map((slot) => slot?.spell ?? null)).toEqual([null, null, "spark"]);
	});
});

describe("the gods", () => {
	test("Kagutsuchi gives Fireball once, and one forgotten stays forgotten", () => {
		let magic = noMagic();

		expect(giveFirstSpells(magic, "kagutsuchi")).toEqual(["fireball"]);
		expect(giveFirstSpells(magic, "kagutsuchi")).toEqual([]);
		forgetSpell(magic, 0);
		expect(giveFirstSpells(magic, "kagutsuchi")).toEqual([]);
		expect(magic.slots).toEqual([null, null, null]);
	});

	test("the gift waits for a free button", () => {
		let magic = noMagic();
		for (let spell of ["spark", "shard", "storm"] as const) learnSpell(magic, spell);

		expect(giveFirstSpells(magic, "kagutsuchi")).toEqual([]);
		forgetSpell(magic, 1);
		expect(giveFirstSpells(magic, "kagutsuchi")).toEqual(["fireball"]);
	});

	test.each(["tyr", "neith", null] as const)(
		"%s leaves the character to find a grimoire",
		(god) => {
			let magic = noMagic();

			expect(giveFirstSpells(magic, god)).toEqual([]);
			expect(learnSpell(magic, "meteor")).toBe("learned");
		},
	);
});

describe("training", () => {
	test("a spell goes up a level after enough uses, and each level asks for as many or more", () => {
		let known = { spell: "fireball", level: 1, uses: 0 } as const;
		let trained = { ...known };
		let ups = Array.from({ length: usesFor("fireball", 1) }, () => practice(trained));

		expect(ups.filter(Boolean)).toHaveLength(1);
		expect(ups.at(-1)).toBe(true);
		expect(trained).toEqual({ spell: "fireball", level: 2, uses: 0 });
		for (let spell of SPELLS) {
			for (let level = 1; level < 40; level++) {
				expect(usesFor(spell, level + 1)).toBeGreaterThanOrEqual(usesFor(spell, level));
			}
		}
	});

	test.each(SPELLS)(
		"%s: its wait falls to its last effect, and its power grows with every level, by less past it",
		(spell) => {
			let last = lastLevelOf(spell);
			for (let level = 1; level < last; level++) {
				let [now, next] = [statsAt(spell, level), statsAt(spell, level + 1)];
				expect(next.power).toBeGreaterThan(now.power);
				expect(next.cooldown).toBeLessThan(now.cooldown);
			}
			let gains: number[] = [];
			for (let level = last; level < last + 20; level++) {
				let [now, next] = [statsAt(spell, level), statsAt(spell, level + 1)];
				expect(next).toMatchObject({ cooldown: now.cooldown });
				gains.push(next.power - now.power);
			}
			expect(gains.every((gain) => gain > 0)).toBe(true);
			expect(gains).toEqual(Array.from(gains).sort((one, other) => other - one));
		},
	);

	test.each(SPELLS)(
		"%s: its price stays to its first effect, and then grows slower than its power",
		(spell) => {
			let first = SPELLBOOK[spell].improvements[0]!.level;
			let fresh = statsAt(spell, 1);
			for (let level = 1; level < lastLevelOf(spell) + 20; level++) {
				let [now, next] = [statsAt(spell, level), statsAt(spell, level + 1)];
				if (level < first) expect(next.mana).toBe(fresh.mana);
				else expect(next.mana).toBeGreaterThan(now.mana);
				expect(next.power / next.mana).toBeGreaterThan(fresh.power / fresh.mana);
			}
		},
	);

	test.each(SPELLS)("%s gains each effect at its level", (spell) => {
		expect([...effectsAt(spell, 1)]).toEqual(SPELLBOOK[spell].innate ?? []);
		for (let { effect, level } of SPELLBOOK[spell].improvements) {
			expect(effectsAt(spell, level - 1).has(effect)).toBe(false);
			expect(effectsAt(spell, level).has(effect)).toBe(true);
			expect(nextImprovement(spell, level - 1)).toEqual({ effect, level });
		}
		expect(nextImprovement(spell, lastLevelOf(spell))).toBeNull();
	});

	test("any spell can be cast at least once without training, and magic gives more of everything", () => {
		let [plain, trained] = [magicStatsOf(0), magicStatsOf(500)];

		expect(plain.power).toBe(1);
		for (let spell of SPELLS) expect(statsAt(spell, 1).mana).toBeLessThanOrEqual(plain.mana);
		expect(trained.mana).toBeGreaterThan(plain.mana);
		expect(trained.recovery).toBeGreaterThan(plain.recovery);
		expect(trained.power).toBeGreaterThan(plain.power);
	});
});
