/**
 * The far view's countryside: farm blocks that never line up, few hedgerows, distances to the
 * shore, slopes that still read through the patchwork, marsh by the water and the fade into the
 * close ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { TERRAIN, VEGETATION } from "~/app/services/simulation/catalog";
import { Simulation } from "~/app/services/simulation/engine";

import { countrysidePixels, FIELD_BLOCK, fieldAt, shoreDistances } from "./countryside";
import { landRange } from "./relief";
import { countrysideBlend } from "./renderer";
import { createView } from "./view";

/** A flat grass map of `width` by `height` at elevation code 10, with a step of 1 m. */
function flatView(width: number, height: number) {
	let view = createView(Simulation.create({ seed: "countryside", width, height }).snapshot());
	view.elevationStep = 1;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			view.layers.terrain.set({ x, y }, TERRAIN.grass);
			view.layers.elevation.set({ x, y }, 10);
			view.layers.vegetation.set({ x, y }, 0);
		}
	}
	return view;
}

/** The brightness of the tile at `x`, `y` in `pixels`, as the sum of its channels. */
function brightness(pixels: Uint8ClampedArray, width: number, x: number, y: number) {
	let offset = (y * width + x) * 4;
	return (pixels[offset] ?? 0) + (pixels[offset + 1] ?? 0) + (pixels[offset + 2] ?? 0);
}

describe("fieldAt", () => {
	test("offsets each row of farm blocks, so their borders never run straight across the map", () => {
		let borders = (y: number) => {
			let found: number[] = [];
			for (let x = 1; x < FIELD_BLOCK * 6; x++) {
				if (fieldAt(x, y).field !== fieldAt(x - 1, y).field) found.push(x);
			}
			return found.join(",");
		};
		expect(borders(FIELD_BLOCK / 2)).not.toBe(borders(FIELD_BLOCK + FIELD_BLOCK / 2));
	});

	test("lines only a few tiles with hedgerows, so the patchwork stays quieter than the town", () => {
		let edges = 0;
		let side = FIELD_BLOCK * 8;
		for (let y = 0; y < side; y++) {
			for (let x = 0; x < side; x++) if (fieldAt(x, y).edge) edges++;
		}
		expect(edges / (side * side)).toBeLessThan(0.03);
	});

	test("answers the same field on every call", () => {
		expect(fieldAt(311, 97)).toEqual(fieldAt(311, 97));
	});
});

test("measures each tile's distance to the nearest tile of the other kind", () => {
	let water = new Uint8Array([1, 0, 0, 0, 0]);
	expect([...shoreDistances(water, 5, 1, 9)]).toEqual([1, 1, 2, 3, 4]);
});

test("shades a slope facing away from the light darker than one facing it", () => {
	let view = flatView(24, 8);
	for (let y = 0; y < 8; y++) {
		for (let x = 0; x < 24; x++) {
			view.layers.elevation.set({ x, y }, ridgeHeight(x));
		}
	}
	let pixels = countrysidePixels(view, landRange(view));
	expect(brightness(pixels, 24, 18, 4)).toBeLessThan(brightness(pixels, 24, 6, 4) * 0.8);
});

/** A ridge: its west face climbs 8 m a tile toward the north-west light, its east face falls away. */
function ridgeHeight(x: number): number {
	return 40 - Math.abs(x - 12) * 8 + 100;
}

test("shades a one-step rise over a few tiles, so it reads as a slope and draws no line", () => {
	let stepAt = (step: number) => {
		let view = flatView(100, 10);
		for (let y = 0; y < 10; y++) {
			for (let x = step; x < 100; x++) view.layers.elevation.set({ x, y }, 11);
		}
		return countrysidePixels(view, landRange(view));
	};
	let near = stepAt(40);
	let far = stepAt(60);
	let shaded = 0;
	for (let x = 30; x < 40; x++) {
		if (Math.abs(brightness(near, 100, x, 5) - brightness(far, 100, x, 5)) > 3) shaded++;
	}
	expect(shaded).toBeGreaterThanOrEqual(3);
});

test("frays a wood's outline, thinning its edge while its heart stays whole", () => {
	let bare = countrysidePixels(flatView(60, 60), { min: 10, max: 10 });
	let view = flatView(60, 60);
	for (let y = 15; y < 45; y++) {
		for (let x = 15; x < 45; x++) view.layers.vegetation.set({ x, y }, VEGETATION.trees);
	}
	let wooded = countrysidePixels(view, { min: 10, max: 10 });
	let same = (x: number, y: number) => brightness(bare, 60, x, y) === brightness(wooded, 60, x, y);
	let thinned = 0;
	let heart = 0;
	for (let i = 15; i < 45; i++) if (same(i, 15)) thinned++;
	for (let i = 18; i < 42; i++) if (same(i, 30)) heart++;
	expect(thinned).toBeGreaterThan(0);
	expect(heart).toBe(0);
});

test("leaves low ground by the water as marsh, greener than any ripe field", () => {
	let view = flatView(16, 4);
	for (let y = 0; y < 4; y++) {
		view.layers.terrain.set({ x: 0, y }, TERRAIN.water);
		view.layers.elevation.set({ x: 0, y }, 9);
	}
	let pixels = countrysidePixels(view, landRange(view));
	let offset = (1 * 16 + 2) * 4;
	expect(pixels[offset + 1] ?? 0).toBeGreaterThan(pixels[offset] ?? 0);
});

test("fades the countryside out between the far zoom and the close art", () => {
	expect(countrysideBlend(4)).toBe(1);
	expect(countrysideBlend(6)).toBe(1);
	expect(countrysideBlend(8)).toBeCloseTo(0.5);
	expect(countrysideBlend(10)).toBe(0);
	expect(countrysideBlend(24)).toBe(0);
});
