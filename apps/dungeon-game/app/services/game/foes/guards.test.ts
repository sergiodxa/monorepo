/**
 * Who guards each floor city: the boss of the stratum before the Abyss, Fafnir on its first stairs, and the six dragons
 * in turns below, each with whelps of its color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readyProgress } from "../../../test/game";
import { bareFloor } from "../floors";
import { DEPTHS } from "../world/balance";
import { bossRuleOf } from "../world/dungeon";
import { newWorld } from "../world/memory";

import { BOSS_OF } from "./bosses";
import { ABYSS_GUARDS, guardOf, isOfAbyss, partyOf } from "./guards";
import { COLOR_OF, NAMED_DRAGONS } from "./named-dragons";

/** The first floor of the Abyss a boss guards. */
const FIRST = DEPTHS.last + DEPTHS.stratum - 1;

/** The playthroughs these look at. */
const SEEDS = Array.from({ length: 30 }, (_, seed) => seed + 1);

/** The bosses only the Abyss has, in the order a playthrough meets them. */
function dragonsOf(seed: number, strata = 26): string[] {
	let world = newWorld({ run: "one", seed });
	return Array.from({ length: strata }, (_, index) =>
		guardOf(seed, FIRST + index * DEPTHS.stratum, world),
	).filter(isOfAbyss);
}

describe("the guard of a floor", () => {
	test("is Fafnir at the end of the first floors of the Abyss, whatever the seed", () => {
		for (let seed of SEEDS) expect(dragonsOf(seed)[0]).toBe("fafnir");
	});

	test("takes turns below: the six are met once each before any comes back, and never twice in a row", () => {
		for (let seed of SEEDS) {
			let met = dragonsOf(seed);
			expect(met.length).toBeGreaterThan(12);
			expect(new Set(met.slice(0, 6))).toEqual(new Set(ABYSS_GUARDS));
			expect(new Set(met.slice(6, 12))).toEqual(new Set(ABYSS_GUARDS));
			for (let [index, species] of met.entries()) expect(species).not.toBe(met[index + 1]);
		}
		expect(new Set(SEEDS.map((seed) => dragonsOf(seed)[1]))).toEqual(new Set(NAMED_DRAGONS));
	});

	test("is the boss of the rule where the Abyss leaves the stairs to another", () => {
		let world = newWorld({ run: "one", seed: 3 });
		for (let floor = DEPTHS.stratum - 1; floor < 400; floor += DEPTHS.stratum) {
			let rule = bossRuleOf(3, floor, world);
			if (rule !== "abyss") expect(guardOf(3, floor, world)).toBe(BOSS_OF[rule]);
		}
	});

	test("waits before the stairs with two whelps of its color", () => {
		let progress = readyProgress();
		let seen = new Set<string>();
		for (
			let floor = FIRST;
			floor < FIRST + 40 * DEPTHS.stratum && seen.size < 6;
			floor += DEPTHS.stratum
		) {
			let species = guardOf(5, floor, progress.world);
			if (!isOfAbyss(species)) continue;
			seen.add(species);
			let room = bareFloor(5, progress, floor).find(({ world }) => (world?.boss ?? null) !== null)!;
			expect(room.foes.map((foe) => foe.species).sort()).toEqual(partyOf(species).sort());
		}
		expect(seen.size).toBe(6);
	});
});

test.each(NAMED_DRAGONS)("%s calls nobody but keeps the whelps of its color", (species) => {
	let whelp = `${COLOR_OF[species]}-whelp`;
	expect(partyOf(species)).toEqual([species, whelp, whelp]);
});
