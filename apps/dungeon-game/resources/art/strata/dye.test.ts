/**
 * The color of a floor never hides what matters on it: every warning, and the light things a player looks for, stand
 * out from the floor of each style about as much as they do without its color, as the eye sees it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { StyleId } from "~/app/services/game/world/types";

import { stratumOfStyle } from "~/app/services/game/world/strata";
import { NEW_STYLES, STYLE_IDS } from "~/app/services/game/world/types";

import { FLOOR_DYES } from "./dye";
import { lookOf } from "./paint";

import type { WholeStratum } from "./index";

import { createStratum } from "./index";

/** How much of its distance to the floor anything may lose, over what it has without the color. */
const MOST_LOST = 0.035;

/** The paints of the warnings of a fight, and how much of the floor each one covers. */
const WARNINGS = {
	slam: "#ff6048",
	roots: "#e8a050",
	shock: "#c8a0ff",
	fire: "#ff9040",
	venom: "#a8e848",
	web: "#e8ecff",
	snare: "#d8b078",
	ice: "#80dcff",
	wave: "#58b8f0",
	shade: "#b080ff",
	burst: "#ff7a3c",
} as const;

/** How much of the floor under a warning its paint covers. */
const COVERED = 0.3;

/** The paints of what a player looks for: bone, a crystal, gold, and a rare gem. */
const SOUGHT = { bone: "#e8e0d0", crystal: "#64c8f0", gold: "#f0c040", gem: "#d060c0" } as const;

/** A paint as its red, green and blue. */
function partsOf(paint: string): number[] {
	return [1, 3, 5].map((at) => Number.parseInt(paint.slice(at, at + 2), 16));
}

/** A color as lightness and two axes of tint, evenly spaced for the eye. */
function seen(parts: ReadonlyArray<number>): number[] {
	let [r = 0, g = 0, b = 0] = parts.map((part) => {
		let share = part / 255;
		return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
	});
	let l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	let m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	let s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

/** How far a paint is from the slabs of a floor, laid over them with some strength. */
function standsOut({ palette, tiles }: WholeStratum, paint: string, strength: number): number {
	let over = partsOf(paint);
	let counts = new Map<string, number>();
	for (let [name, grid] of Object.entries(tiles)) {
		if (!name.startsWith("slab-")) continue;
		for (let key of grid.join("")) counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	let [sum, size] = [0, 0];
	for (let [key, count] of counts) {
		let under = partsOf(palette[key]!);
		let mixed = seen(under.map((part, index) => part + (over[index]! - part) * strength));
		sum += Math.hypot(...seen(under).map((part, index) => part - mixed[index]!)) * count;
		size += count;
	}
	return sum / size;
}

/** The floor of a style with its color, or plain. */
function floorOf(style: StyleId, isDyed: boolean): WholeStratum {
	let worn = NEW_STYLES.find((id) => id === style) ?? null;
	return createStratum(stratumOfStyle(style), 0, worn, isDyed);
}

describe.each(STYLE_IDS)("the floor of the style %s", (style) => {
	let [dyed, plain] = [floorOf(style, true), floorOf(style, false)];

	test.each([
		...Object.entries(WARNINGS).map(([name, paint]) => [name, paint, COVERED] as const),
		...Object.entries(SOUGHT).map(([name, paint]) => [name, paint, 1] as const),
	])("lets the %s be seen as well as it is without its color", (_name, paint, strength) => {
		let share = standsOut(dyed, paint, strength) / standsOut(plain, paint, strength);
		expect(share).toBeGreaterThan(1 - MOST_LOST);
	});

	test("takes its color and leaves everything else as it was", () => {
		let paintsOf = ({ palette, tiles }: WholeStratum, name: string) =>
			Array.from(tiles[name]!.join(""), (key) => palette[key] ?? null);

		expect(Object.keys(dyed.tiles)).toEqual(expect.arrayContaining(Object.keys(plain.tiles)));
		expect(paintsOf(dyed, "slab-single-0")).not.toEqual(paintsOf(plain, "slab-single-0"));
		for (let name of ["face-0-upper", "cap-0", "step-v", "spikes-0", "rubble"]) {
			expect(paintsOf(dyed, name), name).toEqual(paintsOf(plain, name));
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
