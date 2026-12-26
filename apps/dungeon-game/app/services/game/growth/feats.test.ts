/**
 * The feats of the gods as a list: how many each one has, the order the seed gives them, and which of them
 * something that happened counts for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GodId } from "../types";

import { GODS } from "../types";

import type { FeatName, Happening } from "./types";

import { amountOf, featAsked, featsIn, featsOf, nextFeat } from "./feats";

/** The feats a god asks for on the first levels of a seed. */
function order(god: GodId, seed: number, levels: number): FeatName[] {
	let asked: FeatName[] = [];
	let told = [featAsked({ asked }, god)];
	for (let level = 2; level <= levels; level++) {
		asked.push(nextFeat({ asked }, { god, level, seed }));
		told.push(featAsked({ asked }, god));
	}
	return told;
}

const SEEDS = Array.from({ length: 40 }, (_, index) => index + 1);

describe.each(GODS)("%s", (god) => {
	let feats = featsOf(god);

	test("has at least four feats, each with its amount", () => {
		expect(feats.length).toBeGreaterThanOrEqual(4);
		for (let feat of feats) expect(amountOf(god, feat)).toBeGreaterThan(0);
	});

	test("asks for all of them before one repeats, and never for the same twice in a row", () => {
		for (let seed of SEEDS) {
			let told = order(god, seed, feats.length * 3);
			expect(told[0]).toBe(feats[0]);
			for (let start = 0; start < told.length; start += feats.length) {
				let round = told.slice(start, start + feats.length);
				expect(new Set(round).size, `seed ${seed}: ${told.join(", ")}`).toBe(feats.length);
			}
			for (let [at, feat] of told.slice(1).entries()) expect(feat).not.toBe(told[at]);
		}
	});

	test("asks in the same order on the same seed, and in others on other seeds", () => {
		expect(order(god, 7, 12)).toEqual(order(god, 7, 12));
		expect(new Set(SEEDS.map((seed) => order(god, seed, 4).join())).size).toBeGreaterThan(3);
	});
});

test("a change of god starts from the first feat of the new one", () => {
	expect(featAsked({ asked: ["swift", "dodged"] }, "thor")).toBe("heavy");
	expect(nextFeat({ asked: ["dodged"] }, { god: "thor", level: 3, seed: 1 })).not.toBe("heavy");
});

/** A hit on a foe, with what it was besides. */
function struck(changes: Partial<Happening & { kind: "struck" }>): Happening {
	return { kind: "struck", with: "melee", near: 1, isMission: false, ...changes };
}

describe("a hit", () => {
	test("counts for each mark it had, and for the state of the foe", () => {
		expect(featsIn(struck({ marks: ["heavy", "reaped"], near: 3 }), null)).toEqual(
			expect.arrayContaining(["heavy", "reaped", "crowd"]),
		);
		expect(featsIn(struck({ isSlowed: true, isPoisoned: true, isLit: true }), null)).toEqual(
			expect.arrayContaining(["chilled", "venomed", "shone"]),
		);
	});

	test("of fire or of an ally counts for them alone", () => {
		let around = { near: 5, isSlowed: true, isPoisoned: true };
		expect(featsIn(struck({ with: "fire", ...around }), null)).toEqual(["flames"]);
		expect(featsIn(struck({ with: "ally", ...around }), null)).toEqual(["joined"]);
	});
});
