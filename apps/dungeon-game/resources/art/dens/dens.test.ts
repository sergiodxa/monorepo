/**
 * The dens as they are painted: each is unlike the others, its floor lets every warning of the fight be seen, and what
 * lies in it stays inside its walls and leaves room for the ways of the far wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DenId } from "~/app/services/game/world/types";

import { DEN_PLANS } from "~/app/services/game/world/dens";

import type { Pixels } from "../sprite";

import { TILE } from "../sketch";
import { createAbyss } from "../strata/index";
import { knownLook, lookOf } from "../strata/paint";

import { MIDDLE, SIZE } from "./brush";

import { DEN_LOOKS, dressDen, paintDen } from "./index";

/** The dragons with a den. */
const IDS = Object.keys(DEN_LOOKS) as DenId[];

/** The painting of each den. */
const PAINTED = new Map(IDS.map((id) => [id, paintDen(id)]));

/** The paints of the warnings of these fights. */
const WARNINGS = {
	slam: "#ff6048",
	roots: "#e8a050",
	shock: "#c8a0ff",
	fire: "#ff9040",
	venom: "#a8e848",
	ice: "#80dcff",
	wave: "#58b8f0",
} as const;

/** The share of the floor under a warning its paint covers, and the least it changes the color, from 0 to 1. */
const COVERED = 0.3;
const LEAST = 0.075;

/** A color as its red, green and blue. */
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

/** The den's own look on a floor of the Abyss with some rules. */
function lookIn(id: DenId, rules: ReadonlyArray<"caves" | "forge" | "ruins" | "frozen">) {
	let { style } = DEN_PLANS[id];
	return lookOf({ den: id, kind: "boss", rules: [...rules], stratum: "abyss", style }, 104);
}

/** The usual color of the floor around its middle, with what is painted over it. */
function floorAround(id: DenId): number[] {
	let look = lookIn(id, ["caves"]);
	let { palette, tiles } = dressDen(createAbyss(look.rules, look), id);
	let slab = tiles["slab-single-0"]!.join("");
	let { data, width } = PAINTED.get(id)!;
	let sums = [0, 0, 0];
	let count = 0;
	for (let y = MIDDLE[1] - 120; y < MIDDLE[1] + 120; y += 3) {
		for (let x = MIDDLE[0] - 200; x < MIDDLE[0] + 200; x += 3) {
			let at = (y * width + x) * 4;
			let share = data[at + 3]! / 255;
			let under = partsOf(palette[slab[(y % TILE) * TILE + (x % TILE)]!]!);
			sums = sums.map((sum, part) => sum + data[at + part]! * share + under[part]! * (1 - share));
			count++;
		}
	}
	return sums.map((sum) => sum / count);
}

/** Whether anything is painted in a box. */
function hasPaint({ data, width }: Pixels, [left, top, right, bottom]: readonly number[]): boolean {
	for (let y = top!; y < bottom!; y++) {
		for (let x = left!; x < right!; x++) if (data[(y * width + x) * 4 + 3]! > 0) return true;
	}
	return false;
}

describe.each(IDS)("the den of %s", (id) => {
	test("looks the same whatever the rules of its floor are", () => {
		expect(lookIn(id, ["caves", "forge"])).toEqual(lookIn(id, ["ruins", "frozen"]));
		expect(knownLook(lookIn(id, ["caves"]))).toEqual(lookIn(id, ["caves"]));
	});

	test("lets every warning be seen on its floor", () => {
		let floor = floorAround(id);
		for (let [name, paint] of Object.entries(WARNINGS)) {
			let over = partsOf(paint);
			let mixed = seen(floor.map((part, index) => part + (over[index]! - part) * COVERED));
			let change = Math.hypot(...seen(floor).map((part, index) => part - mixed[index]!));
			expect(change, name).toBeGreaterThan(LEAST);
		}
	});

	test("keeps everything inside its walls", () => {
		let painted = PAINTED.get(id)!;
		expect([painted.width, painted.height]).toEqual([SIZE.width, SIZE.height]);
		expect(hasPaint(painted, [0, 0, TILE, SIZE.height])).toBe(false);
		expect(hasPaint(painted, [SIZE.width - TILE, 0, SIZE.width, SIZE.height])).toBe(false);
		expect(hasPaint(painted, [0, SIZE.height - TILE, SIZE.width, SIZE.height])).toBe(false);
	});

	test("leaves the far wall plain where the passage and the stairs are", () => {
		expect(hasPaint(PAINTED.get(id)!, [TILE, 0, 272, TILE * 3])).toBe(false);
		expect(hasPaint(PAINTED.get(id)!, [800, 0, SIZE.width, TILE * 3])).toBe(false);
	});

	test("has a pillar a tile wide and two tall, with a color for every key", () => {
		let { palette, pillar } = DEN_LOOKS[id];
		let grid = pillar();
		expect(grid).toHaveLength(TILE * 2);
		for (let row of grid) expect(row).toHaveLength(TILE);
		for (let key of new Set(grid.join("")))
			if (key !== ".") expect(palette[key], key).toBeDefined();
	});
});

test("the far wall of Fafnir is plain where the door of Tiamat opens", () => {
	expect(hasPaint(PAINTED.get("fafnir")!, [304, 0, 560, TILE * 3])).toBe(false);
});

test("no two dens are painted alike", () => {
	let pictures = new Set(
		[...PAINTED.values()].map(({ data }) => Buffer.from(data).toString("base64")),
	);
	expect(pictures.size).toBe(IDS.length);
	let pillars = new Set(IDS.map((id) => DEN_LOOKS[id].pillar().join("\n")));
	expect(pillars.size).toBe(IDS.length);
});

test("a den nobody knows is painted as no den", () => {
	let look = { ...lookIn("typhon", ["caves"]), den: "toString" as DenId };
	expect(knownLook(look)?.den).toBeNull();
});
