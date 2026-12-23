/**
 * Tests for the renderer's camera: the screen/world conversions, panning and cursor-anchored
 * zooming, framing the map and the culling rect, all checked without a canvas.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { Camera } from "./camera";

import {
	clampToWorld,
	MAX_ZOOM,
	MIN_ZOOM,
	centerOn,
	fitToWorld,
	frameRect,
	pan,
	screenToTile,
	screenToWorld,
	visibleTiles,
	worldToScreen,
	zoomAt,
} from "./camera";

const CAMERA: Camera = { x: 10.5, y: -3.25, zoom: 16 };

describe("screen and world conversions", () => {
	test("round-trips a screen point through world coordinates", () => {
		let screen = { x: 123, y: 456 };
		let back = worldToScreen(CAMERA, screenToWorld(CAMERA, screen));
		expect(back.x).toBeCloseTo(123);
		expect(back.y).toBeCloseTo(456);
	});

	test("round-trips a world point through screen coordinates", () => {
		let world = { x: 42.75, y: 7.5 };
		let back = screenToWorld(CAMERA, worldToScreen(CAMERA, world));
		expect(back.x).toBeCloseTo(42.75);
		expect(back.y).toBeCloseTo(7.5);
	});

	test("maps the viewport's top-left to the camera position", () => {
		expect(screenToWorld(CAMERA, { x: 0, y: 0 })).toEqual({ x: 10.5, y: -3.25 });
	});

	test("floors to the tile under the point, negatives included", () => {
		expect(screenToTile(CAMERA, { x: 0, y: 0 })).toEqual({ x: 10, y: -4 });
		expect(screenToTile(CAMERA, { x: 8, y: 52 })).toEqual({ x: 11, y: 0 });
	});
});

describe("pan", () => {
	test("dragging right and down moves the camera west and north", () => {
		let next = pan(CAMERA, 32, 16);
		expect(next).toEqual({ x: 8.5, y: -4.25, zoom: 16 });
		expect(CAMERA).toEqual({ x: 10.5, y: -3.25, zoom: 16 });
	});

	test("keeps the dragged world point under the pointer", () => {
		let grabbed = screenToWorld(CAMERA, { x: 100, y: 100 });
		let next = pan(CAMERA, 40, -20);
		let after = screenToWorld(next, { x: 140, y: 80 });
		expect(after.x).toBeCloseTo(grabbed.x);
		expect(after.y).toBeCloseTo(grabbed.y);
	});
});

describe("zoomAt", () => {
	test("keeps the world point under the cursor fixed", () => {
		let cursor = { x: 300, y: 200 };
		let before = screenToWorld(CAMERA, cursor);
		let next = zoomAt(CAMERA, cursor, 1.5);
		let after = screenToWorld(next, cursor);
		expect(next.zoom).toBe(24);
		expect(after.x).toBeCloseTo(before.x);
		expect(after.y).toBeCloseTo(before.y);
	});

	test("clamps to the zoom range and still anchors the cursor", () => {
		let cursor = { x: 50, y: 75 };
		let before = screenToWorld(CAMERA, cursor);
		let zoomedIn = zoomAt(CAMERA, cursor, 100);
		let zoomedOut = zoomAt(CAMERA, cursor, 0.001);
		expect(zoomedIn.zoom).toBe(MAX_ZOOM);
		expect(zoomedOut.zoom).toBe(MIN_ZOOM);
		expect(screenToWorld(zoomedIn, cursor).x).toBeCloseTo(before.x);
		expect(screenToWorld(zoomedOut, cursor).y).toBeCloseTo(before.y);
	});
});

describe("centerOn", () => {
	test("puts the world point at the viewport center", () => {
		let camera = centerOn({ width: 800, height: 600 }, { x: 50, y: 40 }, 20);
		expect(worldToScreen(camera, { x: 50, y: 40 })).toEqual({ x: 400, y: 300 });
	});
});

describe("fitToWorld", () => {
	test("shows the whole map, centered", () => {
		let viewport = { width: 800, height: 600 };
		let camera = fitToWorld(viewport, 100, 50);
		let topLeft = worldToScreen(camera, { x: 0, y: 0 });
		let bottomRight = worldToScreen(camera, { x: 100, y: 50 });
		expect(camera.zoom).toBe(8);
		expect(topLeft.x).toBeCloseTo(0);
		expect(bottomRight.x).toBeCloseTo(800);
		expect(topLeft.y).toBeCloseTo(100);
		expect(bottomRight.y).toBeCloseTo(500);
		expect(visibleTiles(camera, viewport, 100, 50)).toEqual({ x: 0, y: 0, width: 100, height: 50 });
	});
});

describe("visibleTiles", () => {
	let viewport = { width: 320, height: 160 };

	test("covers partly visible tiles inside the map", () => {
		expect(visibleTiles({ x: 10.5, y: 4.5, zoom: 32 }, viewport, 100, 100)).toEqual({
			x: 10,
			y: 4,
			width: 11,
			height: 6,
		});
	});

	test("clamps a negative camera position to the map's origin", () => {
		expect(visibleTiles({ x: -3.5, y: -2, zoom: 32 }, viewport, 100, 100)).toEqual({
			x: 0,
			y: 0,
			width: 7,
			height: 3,
		});
	});

	test("clamps at the far edges", () => {
		expect(visibleTiles({ x: 95, y: 98, zoom: 32 }, viewport, 100, 100)).toEqual({
			x: 95,
			y: 98,
			width: 5,
			height: 2,
		});
	});

	test("is empty when the view is off the map", () => {
		let offEast = visibleTiles({ x: 120, y: 0, zoom: 32 }, viewport, 100, 100);
		let offNorth = visibleTiles({ x: 0, y: -20, zoom: 32 }, viewport, 100, 100);
		expect(offEast.width).toBe(0);
		expect(offNorth.height).toBe(0);
	});
});

describe("clampToWorld", () => {
	let viewport = { width: 1280, height: 720 };

	test("zooms in until the map covers the whole window", () => {
		let camera = clampToWorld({ x: 0, y: 0, zoom: 2 }, viewport, 256, 256);
		expect(camera.zoom).toBe(5);
		expect(camera.x + viewport.width / camera.zoom).toBeLessThanOrEqual(256);
		expect(camera.y + viewport.height / camera.zoom).toBeLessThanOrEqual(256);
	});

	test("slides the view back from every edge of the map", () => {
		expect(clampToWorld({ x: -30, y: -10, zoom: 10 }, viewport, 256, 256)).toEqual({
			x: 0,
			y: 0,
			zoom: 10,
		});
		expect(clampToWorld({ x: 250, y: 250, zoom: 10 }, viewport, 256, 256)).toEqual({
			x: 256 - 128,
			y: 256 - 72,
			zoom: 10,
		});
	});

	test("keeps a camera already inside the map as it is", () => {
		let camera = { x: 40, y: 40, zoom: 12 };
		expect(clampToWorld(camera, viewport, 256, 256)).toBe(camera);
	});
});

describe("frameRect", () => {
	/** The screen right of a 300 px panel on an 1000 × 800 map, under nothing else. */
	const FREE = { x: 300, y: 0, width: 700, height: 800 };

	test("leaves the camera alone when the rect already shows beside the panel", () => {
		let camera = { x: 0, y: 0, zoom: 10 };
		expect(frameRect(camera, { x: 40, y: 10, width: 20, height: 20 }, FREE, false)).toBe(camera);
	});

	test("slides a rect under the panel into the free area at the same zoom", () => {
		let framed = frameRect(
			{ x: 0, y: 0, zoom: 10 },
			{ x: 0, y: 0, width: 20, height: 20 },
			FREE,
			false,
		);
		expect(framed?.zoom).toBe(10);
		let start = worldToScreen(framed!, { x: 0, y: 0 });
		expect(start.x).toBeGreaterThanOrEqual(300);
		expect(start.x + 200).toBeLessThanOrEqual(1000);
	});

	test("zooms out only when allowed, for a rect too big for the free area", () => {
		let big = { x: 0, y: 0, width: 140, height: 40 };
		expect(frameRect({ x: 0, y: 0, zoom: 10 }, big, FREE, false)).toBeNull();
		expect(frameRect({ x: 0, y: 0, zoom: 10 }, big, FREE, true)?.zoom).toBe(5);
	});
});
