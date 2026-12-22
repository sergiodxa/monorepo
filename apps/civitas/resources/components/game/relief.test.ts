/**
 * The height tint: the colour ramp stretched across the map's own relief, water by its kind,
 * contour spacing, hill-shading and the legend's marks in metres.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { TERRAIN } from "~/app/services/simulation/catalog";
import { Simulation } from "~/app/services/simulation/engine";

import {
	INLAND_WATER_COLOR,
	gradeHeight,
	snapHeight,
	SEA_COLOR,
	contourInterval,
	contourSegments,
	elevationAt,
	hillShade,
	landColor,
	landRange,
	legendStops,
	terrainPixels,
} from "./relief";
import { createView } from "./view";

/** A small flat map of grass at elevation code 5, with a step of 2 m, for a test to shape. */
function flatView() {
	let view = createView(Simulation.create({ seed: "relief-test", width: 8, height: 6 }).snapshot());
	view.elevationStep = 2;
	for (let y = 0; y < view.height; y++) {
		for (let x = 0; x < view.width; x++) {
			view.layers.terrain.set({ x, y }, TERRAIN.grass);
			view.layers.elevation.set({ x, y }, 5);
			view.layers.vegetation.set({ x, y }, 0);
		}
	}
	return view;
}

/** The colour `terrainPixels` gave the tile at `x`, `y`. */
function pixelAt(pixels: Uint8ClampedArray, width: number, x: number, y: number) {
	let offset = (y * width + x) * 4;
	return [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
}

describe("landColor", () => {
	test("runs from dark green at the lowest land to pale grey at the highest", () => {
		let range = { min: 0, max: 30 };
		let low = landColor(0, range);
		let high = landColor(30, range);

		expect(low[1]).toBeGreaterThan(low[0]);
		expect(low[1]).toBeGreaterThan(low[2]);
		expect(Math.min(...high)).toBeGreaterThan(200);
	});

	test("stretches across the map's own range, so a few metres still change the colour", () => {
		expect(landColor(2, { min: 0, max: 6 })).not.toEqual(landColor(4, { min: 0, max: 6 }));
	});

	test("clamps heights outside the range to its ends", () => {
		let range = { min: 10, max: 20 };

		expect(landColor(-5, range)).toEqual(landColor(10, range));
		expect(landColor(99, range)).toEqual(landColor(20, range));
	});

	test("colours flat land with one mid-low tone", () => {
		expect(landColor(7, { min: 7, max: 7 })).toEqual(landColor(3, { min: 0, max: 10 }));
	});
});

describe("contourInterval", () => {
	test("splits the relief into a handful of bands", () => {
		expect(contourInterval({ min: 0, max: 35 })).toBe(5);
		expect(contourInterval({ min: 0, max: 6 })).toBe(1);
		expect(contourInterval({ min: 100, max: 900 })).toBe(100);
	});

	test("draws none on flat land", () => {
		expect(contourInterval({ min: 4, max: 4 })).toBeNull();
	});
});

describe("hillShade", () => {
	test("brightens slopes facing the north-west light and darkens those facing away", () => {
		expect(hillShade(0)).toBe(1);
		expect(hillShade(4)).toBeGreaterThan(1);
		expect(hillShade(-4)).toBeLessThan(1);
		expect(hillShade(1000)).toBeLessThan(1.3);
	});
});

describe("on a map", () => {
	test("reads heights in metres and the land's range without water", () => {
		let view = flatView();
		view.layers.elevation.set({ x: 3, y: 2 }, 12);
		view.layers.terrain.set({ x: 0, y: 0 }, TERRAIN.water);
		view.layers.elevation.set({ x: 0, y: 0 }, 0);

		expect(elevationAt(view, 3, 2)).toBe(24);
		expect(landRange(view)).toEqual({ min: 10, max: 24 });
	});

	test("paints the sea darker than a lake above sea level", () => {
		let view = flatView();
		view.layers.terrain.set({ x: 0, y: 0 }, TERRAIN.water);
		view.layers.elevation.set({ x: 0, y: 0 }, 0);
		view.layers.terrain.set({ x: 5, y: 3 }, TERRAIN.water);

		let pixels = terrainPixels(view, landRange(view));

		expect(pixelAt(pixels, view.width, 0, 0)).toEqual([...SEA_COLOR]);
		expect(pixelAt(pixels, view.width, 5, 3)).toEqual([...INLAND_WATER_COLOR]);
	});

	test("traces a contour along the edge where the ground crosses a band", () => {
		let view = flatView();
		for (let y = 0; y < view.height; y++) {
			for (let x = 4; x < view.width; x++) view.layers.elevation.set({ x, y }, 8);
		}

		let segments = contourSegments(view, 5);

		expect(segments).toHaveLength(view.height);
		expect(segments[0]).toEqual([4, 0, 4, 1]);
	});

	test("levels to the height of the tile where the drag starts, whatever the area holds", () => {
		let view = flatView();
		view.layers.elevation.set({ x: 1, y: 1 }, 8);
		view.layers.elevation.set({ x: 2, y: 1 }, 3);

		expect(gradeHeight(view, { x: 1, y: 1 })).toBe(8 * view.elevationStep);
		expect(gradeHeight(view, { x: 2, y: 1 })).toBe(3 * view.elevationStep);
	});

	test("rounds a typed height to the step the engine builds, within the map's range", () => {
		let view = flatView();
		let step = view.elevationStep;

		expect(snapHeight(view, step * 7 + step * 0.6)).toBe(step * 8);
		expect(snapHeight(view, step * 7 + step * 0.4)).toBe(step * 7);
		expect(snapHeight(view, -12)).toBe(0);
	});

	test("marks the legend in whole metres across the range", () => {
		expect(legendStops({ min: 0, max: 35 }).map((stop) => stop.meters)).toEqual([0, 9, 18, 26, 35]);
	});
});
