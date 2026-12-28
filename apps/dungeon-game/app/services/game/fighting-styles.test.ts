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

/** The most gods that can share a weapon, or a branch. */
const MOST = 2;

/** The gods who wait for a weapon of their own that the game does not have yet: until then they share one. */
const WAITING: ReadonlyArray<GodId> = ["illapa", "amaterasu", "shu", "hades"];

/** The weapon a god gives. */
function weaponOf(god: GodId): string {
	let { right } = GIFTS[god];
	return right?.type === "weapon" ? right.weapon : "none";
}

/** The gods who are more than there should be in their group. */
function crowded(gods: ReadonlyArray<GodId>, groupOf: (god: GodId) => string): GodId[] {
	return gods.filter((god) => {
		let group = gods.filter((other) => groupOf(other) === groupOf(god));
		return group.length > MOST;
	});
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

	test("shares a branch with one other god at most", () => {
		expect(crowded(GODS, (god) => GOD_BRANCHES[god])).toEqual([]);
	});

	test("shares a weapon with one other god at most, besides the ones who wait for theirs", () => {
		let settled = GODS.filter((god) => !WAITING.includes(god));
		expect(crowded(settled, weaponOf)).toEqual([]);
	});

	test("is never the weapon and the branch of another", () => {
		let pairs = GODS.map((god) => `${weaponOf(god)} ${GOD_BRANCHES[god]}`);
		expect(new Set(pairs).size).toBe(GODS.length);
	});
});
