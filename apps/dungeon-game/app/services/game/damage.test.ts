/**
 * Checks the types of damage: every weapon and every spell does one, those of weapons and those of magic
 * never mix, and the hits that reach a foe carry it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	damageOfSpell,
	followsWeapon,
	MAGIC_DAMAGE_TYPES,
	WEAPON_DAMAGE,
	WEAPON_DAMAGE_TYPES,
} from "./damage";
import { SPELLBOOK, SPELLS } from "./magic/spells";
import { WEAPON_KINDS } from "./types";

describe("the types of damage", () => {
	test("each kind of weapon does one of the three of weapons", () => {
		for (let kind of WEAPON_KINDS) expect(WEAPON_DAMAGE_TYPES).toContain(WEAPON_DAMAGE[kind]);
		expect(WEAPON_DAMAGE["short-sword"]).toBe("slash");
		expect(WEAPON_DAMAGE.bow).toBe("pierce");
		expect(WEAPON_DAMAGE.fists).toBe("blunt");
	});

	test("each spell of the elements does one of the eight of magic, and only animals, runes and what is made for a fight do another", () => {
		let physical = SPELLS.filter((spell) => !MAGIC_DAMAGE_TYPES.includes(damageOfSpell(spell)));
		let branches = new Set(physical.map((spell) => SPELLBOOK[spell].element));
		expect([...branches]).toEqual([
			"nature",
			"runes",
			"forge",
			"threads",
			"portals",
			"war",
			"protection",
			"body",
			"sound",
		]);
		expect(damageOfSpell("blast-rune")).toBe("blunt");
		expect(damageOfSpell("runic-circle")).toBe("blunt");
		expect(damageOfSpell("meteor")).toBe("fire");
		expect(damageOfSpell("shard")).toBe("ice");
		expect(damageOfSpell("storm")).toBe("lightning");
	});

	test("the spells of the forge do that of the weapon in the hands, but for the armor they call", () => {
		let following = SPELLS.filter(followsWeapon);
		expect(following).toEqual(["enchanted-edge", "floating-shield", "sword-rain"]);
	});
});
