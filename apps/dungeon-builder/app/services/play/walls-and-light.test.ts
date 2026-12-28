/**
 * How the rock stands around dug tiles, what is drawn over what, and where the light reaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { World } from "~/app/services/game/types";

import { depthOf, rocksInFront } from "./depth";
import { worldOf } from "./fake-world";
import { AMBIENT, LightField, reachOf } from "./light";
import { rockHeight } from "./walls";

const OPTIONS = { reach: 2, isCut: false };

/** The whole floor, a letter for each tile: tall, low, buried, or a dot for a dug one. */
function drawHeights(world: World, isCut = false): string[] {
	return Array.from({ length: world.height }, (_, y) =>
		Array.from({ length: world.width }, (_, x) => {
			if (world.tiles[y * world.width + x]?.ground === "floor") return ".";
			return rockHeight(world, x, y, { ...OPTIONS, isCut }).charAt(0);
		}).join(""),
	);
}

describe("rockHeight", () => {
	test("stands behind a room and is cut in front of it", () => {
		let world = worldOf(["######", "######", "##..##", "##..##", "######", "######"]);
		expect(drawHeights(world)).toEqual([
			"bbbbbb",
			"bttttb",
			"bt..lb",
			"bt..lb",
			"btlllb",
			"bbbbbb",
		]);
	});

	test("is cut between two corridors, so the one behind is seen", () => {
		let world = worldOf(["#####", ".....", "#####", ".....", "#####"]);
		expect(drawHeights(world)[2]).toBe("lllll");
		expect(drawHeights(world)[0]).toBe("ttttt");
	});

	test("is cut everywhere to dig", () => {
		let world = worldOf(["####", "#..#", "####"]);
		expect(drawHeights(world, true)).toEqual(["llll", "l..l", "llll"]);
	});
});

describe("depth", () => {
	test("goes from the back to the front", () => {
		expect(depthOf({ x: 1.5, y: 1.5 })).toBeLessThan(depthOf({ x: 1.6, y: 1.5 }));
	});

	test("puts a trap under whoever stands on its tile, wherever they step", () => {
		let trap = depthOf({ x: 1.5, y: 1.5 }, "flat");
		expect(trap).toBeLessThan(depthOf({ x: 1.05, y: 1.05 }));
	});

	test("draws again only the rock on the side of the camera", () => {
		let world = worldOf(["###", "#.#", "#.#"]);
		expect(rocksInFront(world, { x: 1.5, y: 1.5 })).toEqual([5, 8]);
		expect(rocksInFront(world, { x: 1.5, y: 2.5 })).toEqual([8]);
	});
});

describe("light", () => {
	let light = { x: 0.5, y: 0.5, color: [1, 1, 1], radius: 4, power: 1 } as const;

	test("does not cross a wall into another corridor", () => {
		let world = worldOf(["....", "####", "####", "...."]);
		let reached = reachOf(world, light);
		expect(reached.has(3)).toBe(true);
		expect(reached.has(4)).toBe(true);
		expect(reached.has(8)).toBe(false);
		expect(reached.has(12)).toBe(false);
	});

	test("goes down in steps to the dark of the dungeon", () => {
		let world = worldOf(["........"]);
		let field = new LightField(world);
		field.shine([light]);
		let near = field.brightnessAt({ x: 0.5, y: 0.5 });
		let far = field.brightnessAt({ x: 3, y: 0.5 });
		let dark = field.brightnessAt({ x: 7.5, y: 0.5 });
		expect(near).toBeGreaterThan(far);
		expect(far).toBeGreaterThan(dark);
		expect(dark).toBeCloseTo((AMBIENT[0] + AMBIENT[1] + AMBIENT[2]) / 3);
		let levels = new Set<number>();
		for (let x = 0.5; x < 8; x += 0.05) {
			levels.add(Math.round(field.brightnessAt({ x, y: 0.5 }) * 1000));
		}
		expect(levels.size).toBeLessThanOrEqual(6);
	});

	test("forgets the lights that went away", () => {
		let field = new LightField(worldOf(["...."]));
		field.shine([light]);
		field.shine([]);
		expect(field.brightnessAt({ x: 0.5, y: 0.5 })).toBeCloseTo(
			(AMBIENT[0] + AMBIENT[1] + AMBIENT[2]) / 3,
		);
	});
});
