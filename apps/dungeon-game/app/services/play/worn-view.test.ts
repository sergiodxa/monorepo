/**
 * The status shows what the character really wears, and all of it fits beside the belt however much is
 * about to break.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Gear } from "~/app/services/game/types";

import { plainArmor, plainWeapon, startingGear } from "~/app/services/game/gear";

import { layHud } from "./hud-layout";
import { WORN, wornView } from "./worn-view";

/** What the status shows of some gear, by its slots. */
function slotsOf(gear: Gear): string[] {
	return wornView(gear).map(({ slot }) => slot);
}

test("the weapon, the armor and the off hand are always there, and are the real ones", () => {
	let gear = { ...startingGear(), main: plainWeapon("h", "steel", "hammer") };
	let dagger = plainWeapon("d", "iron", "dagger");

	expect(slotsOf(startingGear())).toEqual(["main", "body", "off"]);
	expect(wornView({ ...startingGear(), off: dagger })[2]!.item).toBe(dagger);
	expect(wornView({ ...gear, off: null }).map(({ item }) => item)).toEqual([gear.main, gear.body]);
});

test("a lost piece leaves its place empty", () => {
	let gear = { ...startingGear(), main: null, off: null };
	expect(wornView(gear).map(({ item }) => item)).toEqual([null, gear.body, null]);
});

test("the head and the feet come only while they are about to break, in the same room", () => {
	let head = plainArmor("head", "iron", "head");
	let feet = plainArmor("feet", "iron", "feet");
	let whole = { ...startingGear(), head, feet };
	let worn = {
		...whole,
		head: { ...head, condition: 0.2 },
		feet: { ...feet, condition: 0.1 },
	};

	expect(slotsOf(whole)).toEqual(["main", "body", "off"]);
	expect(slotsOf(worn)).toEqual(["main", "body", "off", "head", "feet"]);
	for (let gear of [whole, worn, { ...worn, feet }]) {
		let shown = wornView(gear);
		for (let shape of ["wide", "sideways", "upright"] as const) {
			let { belt, gear: at, panel } = layHud(shape, 222);
			let limit = shape === "upright" ? panel : belt - 2;
			let last = shown.at(-1)!;
			let end = last.x + (last.bar === 0 ? WORN.icon - 1 : WORN.icon + last.bar);
			expect(at.x + end).toBeLessThanOrEqual(limit);
		}
		for (let [index, { bar, x }] of shown.entries()) {
			let next = shown[index + 1];
			if (next) expect(next.x).toBeGreaterThanOrEqual(x + WORN.icon + bar);
		}
	}
});
