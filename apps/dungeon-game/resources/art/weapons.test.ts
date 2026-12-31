/**
 * Every weapon is drawn whole in each metal, and whatever the character does with it, the hand that
 * holds it stays on its handle and the body asked for exists.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DEFAULT_LOOK, HAIRSTYLES } from "~/app/services/game/look";
import { writtenOf } from "~/app/test/pixel-art";

import type { Material, View } from "./hero";
import type { Drawing } from "./item";
import type { Act, Facing } from "./wield";

import { fightFrames, heroFrames, heroPalette } from "./hero";
import { ARROWS, BOWS, fistIn, METALS, WEAPON_KINDS, WEAPONS } from "./weapons";
import { GRIPS, stanceOf } from "./wield";

const FACINGS: Facing[] = ["down", "up", "left", "right"];
const ACTS: Act[] = ["rest", "swing", "heave", "slam", "thrust", "draw", "punch"];
const MATERIALS: (Material | null)[] = [null, "leather", "iron", "steel", "orichalcum"];
const VIEWS: View[] = ["down", "side", "up"];

/** Checks that a drawing is a rectangle and knows every color it uses. */
function expectWhole({ grid, palette }: Pick<Drawing, "grid" | "palette">): void {
	expect(new Set(grid.map((row) => row.length)).size).toBe(1);
	let keys = [...new Set(grid.join("").replaceAll(".", ""))];
	expect(keys.filter((key) => palette[key] === undefined)).toEqual([]);
}

test.each(METALS)("every weapon of %s is whole", (metal) => {
	for (let weapon of Object.values(WEAPONS)) expectWhole(writtenOf({ bitmap: weapon[metal] }));
	for (let [, bitmap] of BOWS[metal]) expectWhole(writtenOf({ bitmap }));
	expectWhole(writtenOf({ bitmap: ARROWS[metal] }));
});

test("a bow keeps its size as its string goes back", () => {
	let [rest, half, full] = (["rest", "half", "full"] as const).map((pull) => BOWS.iron.frame(pull));
	for (let { height, width } of [half!, full!]) {
		expect([height, width]).toEqual([rest!.height, rest!.width]);
	}
	expect(full!.toImage()).not.toEqual(half!.toImage());
});

test("each grip is on the drawing of its weapon", () => {
	for (let [kind, [x, y]] of Object.entries(GRIPS)) {
		let bitmap =
			kind === "bow" ? BOWS.iron.frame("rest") : WEAPONS[kind as keyof typeof WEAPONS].iron;
		expect(bitmap.get(Math.floor(x), Math.floor(y))).toMatch(/[^o]/);
	}
});

describe("the poses of a fight", () => {
	test.each(HAIRSTYLES)("are whole with %s hair, whatever is worn", (hair) => {
		for (let material of MATERIALS) {
			let look = { ...DEFAULT_LOOK, hair };
			let outfit = { head: material, body: material, feet: material, hands: material };
			let palette = heroPalette(look, outfit);
			expectWhole(writtenOf({ bitmap: fistIn(palette) }));
			for (let views of Object.values(fightFrames(look, outfit))) {
				for (let grid of Object.values(views).flat()) {
					expectWhole({ grid, palette });
					expect([grid[0]!.length, grid.length]).toEqual([16, 24]);
				}
			}
		}
	});

	test("show a cestus on the hands and leave the neck bare", () => {
		let outfit = { head: null, body: null, feet: null, hands: "iron" as const };
		let bare = heroPalette(DEFAULT_LOOK, { ...outfit, hands: null });
		let worn = heroPalette(DEFAULT_LOOK, outfit);

		expect(worn.f).not.toBe(bare.f);
		expect(bare.f).toBe(bare.s);
		for (let view of VIEWS) {
			for (let frame of fightFrames(DEFAULT_LOOK, outfit).jab[view]) {
				expect(frame.join("")).toMatch(/[fF]/);
			}
		}
		expect(heroFrames(DEFAULT_LOOK, outfit).walk.down[0]![14]).toContain("SS");
	});
});

describe("the stance", () => {
	let outfit = { head: null, body: null, feet: null };
	let frames = { ...heroFrames(DEFAULT_LOOK, outfit), ...fightFrames(DEFAULT_LOOK, outfit) };

	test.each(WEAPON_KINDS)("of a %s always has a body and a hand near it", (weapon) => {
		for (let act of ACTS) {
			for (let facing of FACINGS) {
				for (let share of [0, 0.25, 0.5, 0.75, 1]) {
					for (let step of [0, 1, 2]) {
						let stance = stanceOf({ weapon, act, facing, share, step, other: "dagger" });
						expect(frames[stance.pose][stance.view][stance.frame]).toBeDefined();
						for (let { turn, x, y } of stance.held) {
							expect(Number.isFinite(turn)).toBe(true);
							expect(Math.abs(x)).toBeLessThanOrEqual(9);
							expect(y).toBeGreaterThanOrEqual(-25);
							expect(y).toBeLessThanOrEqual(0);
						}
					}
				}
			}
		}
	});

	test("of a hand is the mirror of the other one, facing the other side", () => {
		let sides = [
			["down", "down"],
			["up", "up"],
			["left", "right"],
			["right", "left"],
		] as const;
		for (let act of ["rest", "swing", "thrust"] as const) {
			for (let [facing, opposite] of sides) {
				let moment = { weapon: "long-sword", act, share: 0.4 } as const;
				let [left] = stanceOf({ ...moment, facing, hand: "left" }).held;
				let [right] = stanceOf({ ...moment, facing: opposite, hand: "right" }).held;
				expect(left).toEqual({ ...right, hand: "left", x: -right!.x, turn: -right!.turn });
			}
		}
	});

	test("shows each hand on its own side of the character", () => {
		for (let act of ["rest", "swing"] as const) {
			let moment = { weapon: "short-sword", other: "dagger", act, share: 0 } as const;
			for (let hand of ["right", "left"] as const) {
				let front = stanceOf({ ...moment, hand, facing: "down" }).held;
				let back = stanceOf({ ...moment, hand, facing: "up" }).held;
				let waits = hand === "right" ? "left" : "right";
				let sideOf = (held: typeof front) => Math.sign(held.find((one) => one.hand === waits)!.x);
				expect(sideOf(front)).toBe(waits === "right" ? -1 : 1);
				expect(sideOf(back)).toBe(waits === "right" ? 1 : -1);
			}
		}
	});

	test("puts the near hand before the body and the far one behind it", () => {
		for (let act of ["rest", "swing", "thrust"] as const) {
			for (let hand of ["right", "left"] as const) {
				for (let facing of ["right", "left"] as const) {
					let moment = { weapon: "dagger", other: "dagger", act, share: 0.5 } as const;
					for (let one of stanceOf({ ...moment, hand, facing }).held) {
						expect(one.isFront).toBe(one.hand === facing);
					}
				}
			}
		}
	});

	test("lets go of the string at the end of a shot", () => {
		let shot = { weapon: "bow", act: "draw", facing: "right" } as const;
		let pulls = [0, 0.3, 0.6, 0.9].map((share) => stanceOf({ ...shot, share }).pull);

		expect(pulls).toEqual(["rest", "half", "full", "rest"]);
	});
});

test("a dagger is shorter than a short sword, and that one than a long sword", () => {
	let kinds = ["dagger", "short-sword", "long-sword", "heavy-sword"] as const;
	let lengths = kinds.map((kind) => WEAPONS[kind].steel.height);

	expect(lengths).toEqual([...new Set(lengths)].sort((one, other) => one - other));
});
