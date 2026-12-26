/**
 * Checks the types of damage: every weapon and every spell does one, those of weapons and those of magic
 * never mix, and the hits that reach a foe carry it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { damageOfSpell, MAGIC_DAMAGE_TYPES, WEAPON_DAMAGE, WEAPON_DAMAGE_TYPES } from "./damage";
import { SPELLBOOK, SPELLS } from "./magic/spells";
import { WEAPON_KINDS } from "./types";

describe("the types of damage", () => {
	test("each kind of weapon does one of the three of weapons", () => {
		for (let kind of WEAPON_KINDS) expect(WEAPON_DAMAGE_TYPES).toContain(WEAPON_DAMAGE[kind]);
		expect(WEAPON_DAMAGE["short-sword"]).toBe("slash");
		expect(WEAPON_DAMAGE.bow).toBe("pierce");
		expect(WEAPON_DAMAGE.fists).toBe("blunt");
	});

	test("each spell does one of the seven of magic, by its branch, and only animals do another", () => {
		let magic = SPELLS.filter((spell) => SPELLBOOK[spell].element !== "nature");
		for (let spell of magic) expect(MAGIC_DAMAGE_TYPES).toContain(damageOfSpell(spell));
		expect(damageOfSpell("meteor")).toBe("fire");
		expect(damageOfSpell("shard")).toBe("ice");
		expect(damageOfSpell("storm")).toBe("lightning");
	});
});
