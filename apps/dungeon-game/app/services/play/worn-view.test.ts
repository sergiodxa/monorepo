/**
 * The status shows what the character really wears and how whole each thing is, and all of it fits beside
 * the belt.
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

test("both hands and the armor are always there, and are the real ones", () => {
	let gear = { ...startingGear(), right: plainWeapon("h", "steel", "hammer"), left: null };
	let dagger = plainWeapon("d", "iron", "dagger");

	expect(slotsOf(startingGear())).toEqual(["left", "right", "body"]);
	expect(wornView({ ...startingGear(), left: dagger })[0]!.item).toBe(dagger);
	expect(wornView(gear).map(({ item }) => item)).toEqual([gear.right, gear.body]);
});

test("a lost piece leaves its place empty", () => {
	let gear = { ...startingGear(), right: null, left: null };
	expect(wornView(gear).map(({ item }) => item)).toEqual([null, null, gear.body]);
});

test("the headpiece and the boots show how whole they are from the moment they are worn", () => {
	let head = plainArmor("head", "iron", "head");
	let feet = plainArmor("feet", "iron", "feet");
	let whole = { ...startingGear(), head, feet };

	expect(slotsOf(whole)).toEqual(["left", "right", "head", "body", "feet"]);
	expect(slotsOf({ ...whole, head: null })).toEqual(["left", "right", "body", "feet"]);
	expect(wornView(whole).map(({ isAtRisk }) => isAtRisk)).not.toContain(true);

	let worn = wornView({ ...whole, feet: { ...feet, condition: 0.1 } });
	expect(worn.filter(({ isAtRisk }) => isAtRisk).map(({ slot }) => slot)).toEqual(["feet"]);
});

test("a mythic piece shows no bar, and is never at risk", () => {
	let body = { ...plainArmor("body", "iron", "body"), rarity: "mythic", condition: 0 } as const;
	let shown = wornView({ ...startingGear(), body });
	expect(shown.map(({ hasBar, slot }) => [slot, hasBar])).toEqual([
		["left", true],
		["right", true],
		["body", false],
	]);
	expect(shown.some(({ isAtRisk }) => isAtRisk)).toBe(false);
});

test.each(["wide", "sideways", "upright"] as const)(
	"five things fit on a screen held %s",
	(shape) => {
		let gear = {
			...startingGear(),
			head: plainArmor("head", "iron", "head"),
			feet: plainArmor("feet", "iron", "feet"),
		};
		let shown = wornView(gear);
		let { belt, energy, gear: at, height, panel } = layHud(shape, 222);
		let size = WORN.icon + WORN.bar.width;

		expect(WORN.step).toBeGreaterThan(size);
		expect(at.x + shown.at(-1)!.x + size).toBeLessThanOrEqual(
			shape === "upright" ? panel : belt - 2,
		);
		expect(at.y - 1 + WORN.bar.height).toBeLessThanOrEqual(shape === "upright" ? height : energy);
	},
);
