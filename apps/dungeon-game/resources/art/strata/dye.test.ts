/**
 * The color of a floor never hides what matters on it: every warning, and the light things a player looks for, stand
 * out from the floor of each style about as much as they do without its color, as the eye sees it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { StyleId } from "~/app/services/game/world/types";
import type { Covers } from "~/app/test/seen";

import { stratumOfStyle } from "~/app/services/game/world/strata";
import { NEW_STYLES, STYLE_IDS } from "~/app/services/game/world/types";
import { MATTERS, MOST_LOST, partsOf, seen, standsOut } from "~/app/test/seen";
import { paintsOf } from "~/app/test/tiles";

import { FLOOR_DYES, lightOf } from "./dye";
import { lookOf } from "./paint";

import type { WholeStratum } from "./index";

import { createAbyss, createStratum } from "./index";

/** The paints of the slabs of a floor. */
function slabsOf({ tiles }: Pick<WholeStratum, "tiles">): Covers {
	let counts = new Map<string, number>();
	for (let [name, tile] of Object.entries(tiles)) {
		if (!name.startsWith("slab-")) continue;
		for (let paint of paintsOf(tile)) {
			if (paint !== null) counts.set(paint, (counts.get(paint) ?? 0) + 1);
		}
	}
	return counts;
}

/** The floor of a style with its color, or plain. */
function floorOf(style: StyleId, isDyed: boolean): WholeStratum {
	let worn = NEW_STYLES.find((id) => id === style) ?? null;
	return createStratum(stratumOfStyle(style), 0, worn, isDyed);
}

describe.each(STYLE_IDS)("the floor of the style %s", (style) => {
	let [dyed, plain] = [floorOf(style, true), floorOf(style, false)];

	test.each(MATTERS)(
		"lets the %s be seen as well as it is without its color",
		(_name, paint, strength) => {
			let share =
				standsOut(slabsOf(dyed), paint, strength) / standsOut(slabsOf(plain), paint, strength);
			expect(share).toBeGreaterThan(1 - MOST_LOST);
		},
	);

	test("takes its color and leaves everything else as it was", () => {
		let paintsIn = ({ tiles }: WholeStratum, name: string) => paintsOf(tiles[name]!);

		expect(Object.keys(dyed.tiles)).toEqual(expect.arrayContaining(Object.keys(plain.tiles)));
		expect(paintsIn(dyed, "slab-single-0")).not.toEqual(paintsIn(plain, "slab-single-0"));
		for (let name of ["face-0-upper", "cap-0", "step-v", "spikes-0", "rubble"]) {
			expect(paintsIn(dyed, name), name).toEqual(paintsIn(plain, name));
		}
	});
});

test("no two styles of a stratum have floors of the same color", () => {
	for (let one of STYLE_IDS) {
		for (let other of STYLE_IDS) {
			if (one >= other || stratumOfStyle(one) !== stratumOfStyle(other)) continue;
			let [a, b] = [one, other].map((style) => seen(partsOf(FLOOR_DYES[style])));
			let apart = Math.hypot(...a!.map((part, index) => part - b![index]!));
			expect(apart, `${one} and ${other}`).toBeGreaterThan(0.05);
		}
	}
});

test("the places with a light of their own keep the plain floor", () => {
	let world = { rules: ["caves"], stratum: "caves", style: "mine" } as const;
	for (let kind of ["safe", "hall", "court", "sanctuary", "lair", "city"] as const) {
		expect(lookOf({ ...world, kind }, 12).isDyed, kind).toBe(false);
	}
	for (let kind of ["entrance", "camp", "combat", "stairs", "boss"] as const) {
		expect(lookOf({ ...world, kind }, 12).isDyed, kind).toBe(true);
	}
	expect(lookOf(world, 12).isDyed).toBe(true);
	expect(lookOf(world, 15).isDyed).toBe(false);
});

describe("the floors of the Abyss", () => {
	/** How light the floor of a style is there. */
	function lightBelow(style: StyleId, isDyed: boolean): number {
		let worn = NEW_STYLES.find((id) => id === style) ?? null;
		let below = createAbyss(["caves", "frozen"], {
			isDyed,
			stratum: stratumOfStyle(style),
			style: worn,
		});
		let counts = slabsOf(below);
		let palette = Object.fromEntries([...counts.keys()].map((paint) => [paint, paint]));
		return lightOf(palette, counts);
	}

	test.each(["caves", "catacombs", "garden", "frozen"] as const)(
		"keep the light loot is found by in %s",
		(style) => {
			let share = lightBelow(style, true) / lightBelow(style, false);
			expect(share).toBeGreaterThan(0.92);
			expect(share).toBeLessThan(1);
		},
	);
});
