/**
 * Checks what each god offers beside the rest: every one has a place in the order, a weapon and a spell of
 * their branch, and no weapon or branch is shared by many.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GodId } from "./types";

import { STYLE_ORDER, styleBeside } from "./fighting-styles";
import { GIFTS, GOD_BRANCHES } from "./gifts";
import { SPELLBOOK } from "./magic/spells";
import { GODS } from "./types";

/** The gods who wait for a branch of their own that the game does not have yet: until then they share one. */
const WAITING: ReadonlyArray<GodId> = ["hecate", "ogun"];

/** The weapon a god gives. */
function weaponOf(god: GodId): string {
	let { right } = GIFTS[god];
	return right?.type === "weapon" ? right.weapon : "none";
}

/** The gods who are in a group of more than some. */
function crowded(
	gods: ReadonlyArray<GodId>,
	most: number,
	groupOf: (god: GodId) => string,
): GodId[] {
	return gods.filter((god) => gods.filter((one) => groupOf(one) === groupOf(god)).length > most);
}

describe("the order of the styles", () => {
	test("has every god once", () => {
		expect(STYLE_ORDER).toHaveLength(GODS.length);
		expect(new Set(STYLE_ORDER)).toEqual(new Set(GODS));
	});

	test("goes around its ends both ways", () => {
		let [first, last] = [STYLE_ORDER[0]!, STYLE_ORDER.at(-1)!];
		expect(styleBeside(last, 1)).toBe(first);
		expect(styleBeside(first, -1)).toBe(last);
		let seen = new Set<GodId>();
		for (let god = first; !seen.has(god); god = styleBeside(god, 1)) seen.add(god);
		expect(seen.size).toBe(GODS.length);
	});
});

describe("what a god gives", () => {
	test.each(GODS)("with %s is a weapon and a first spell of their branch", (god) => {
		expect(weaponOf(god)).not.toBe("none");
		expect(SPELLBOOK[GIFTS[god].spells[0]!].element).toBe(GOD_BRANCHES[god]);
	});

	test("is of a branch no other god has, besides the ones who wait for theirs", () => {
		let settled = GODS.filter((god) => !WAITING.includes(god));
		expect(crowded(settled, 1, (god) => GOD_BRANCHES[god])).toEqual([]);
	});

	test("shares a weapon with one other god at most", () => {
		expect(crowded(GODS, 2, weaponOf)).toEqual([]);
	});

	test("is never the weapon and the branch of another", () => {
		let pairs = GODS.map((god) => `${weaponOf(god)} ${GOD_BRANCHES[god]}`);
		expect(new Set(pairs).size).toBe(GODS.length);
	});
});
