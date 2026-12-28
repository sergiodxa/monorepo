/**
 * The view and the floor: a place goes to the screen and back, and zooming keeps what is under the pointer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Camera } from "./camera";
import { centerOf, toFloor, toPixels } from "./iso";

/** A camera on a page of 1280 by 720. */
function open(density = 1): Camera {
	let camera = new Camera(24, 24);
	camera.resize(1280 * density, 720 * density, density);
	return camera;
}

describe("iso", () => {
	test("goes down and right along x, and down and left along y", () => {
		expect(toPixels({ x: 1, y: 0 })).toEqual({ x: 32, y: 16 });
		expect(toPixels({ x: 0, y: 1 })).toEqual({ x: -32, y: 16 });
	});

	test("comes back to the same place", () => {
		expect(toFloor(toPixels({ x: 7.25, y: 3.5 }))).toEqual({ x: 7.25, y: 3.5 });
		expect(centerOf({ x: 7.9, y: 3 })).toEqual({ x: 7.5, y: 3.5 });
	});
});

describe("Camera", () => {
	test("puts what it looks at in the middle, on a whole pixel", () => {
		let camera = open();
		camera.look({ x: 10.3, y: 200.7 });
		expect(Number.isInteger(camera.origin.x)).toBe(true);
		let { x, y } = camera.toScreen({ x: 10.3, y: 200.7 });
		expect(Math.abs(x - 640)).toBeLessThanOrEqual(0.5);
		expect(Math.abs(y - 360)).toBeLessThanOrEqual(0.5);
	});

	test("zooms by whole numbers and keeps what is under the pointer", () => {
		let camera = open();
		camera.look({ x: 0, y: 300 });
		let pointer = { x: 300, y: 500 };
		let before = camera.toArt(pointer);
		camera.zoom(1, pointer);
		let after = camera.toArt(pointer);
		expect(camera.scale).toBe(3);
		expect(Math.abs(after.x - before.x)).toBeLessThan(0.5);
		expect(Math.abs(after.y - before.y)).toBeLessThan(0.5);
	});

	test("goes back to a view on a screen of another density", () => {
		let camera = open();
		camera.look({ x: 40, y: 300 });
		let other = open(2);
		other.restore(camera.view);
		expect(other).toMatchObject({ x: 40, y: 300, scale: 4 });
	});

	test("stays between its closest and its farthest", () => {
		let camera = open(3);
		camera.zoom(-100, { x: 0, y: 0 });
		expect(camera.scale).toBe(1);
		camera.zoom(100, { x: 0, y: 0 });
		expect(camera.scale).toBe(12);
	});

	test("never leaves the floor", () => {
		let camera = open();
		camera.pan(-1e6, -1e6);
		expect(camera).toMatchObject({ x: -768, y: 0 });
		camera.pan(1e6, 1e6);
		expect(camera).toMatchObject({ x: 768, y: 768 });
	});

	test.each([
		{ page: "a computer", width: 1280, height: 720, density: 1, scale: 1 },
		{ page: "a taller window", width: 1440, height: 900, density: 1, scale: 2 },
		{ page: "an iPad", width: 820, height: 1180, density: 2, scale: 2 },
		{ page: "an iPad mini", width: 744, height: 1133, density: 2, scale: 2 },
		{ page: "an iPad on its side", width: 1180, height: 820, density: 2, scale: 3 },
	])("frames a part of the floor whole on $page", ({ density, height, scale, width }) => {
		let camera = new Camera(24, 24);
		camera.resize(width * density, height * density, density);
		camera.frame({ left: -418, top: 142, right: 222, bottom: 514 });
		expect(camera.scale).toBe(scale);
		let { bottom, left, right, top } = camera.region;
		expect(left).toBeLessThanOrEqual(-418);
		expect(top).toBeLessThanOrEqual(142);
		expect(right).toBeGreaterThanOrEqual(222);
		expect(bottom).toBeGreaterThanOrEqual(514);
	});

	test("moves what it frames away from what covers the left of a narrow page", () => {
		let camera = new Camera(24, 24);
		camera.resize(744, 1133, 1);
		camera.frame({ left: -418, top: 142, right: 222, bottom: 514 }, 80);
		expect(camera.toScreen({ x: -418, y: 142 }).x).toBeGreaterThanOrEqual(80);
		expect(camera.toScreen({ x: 222, y: 514 }).x).toBeLessThanOrEqual(744);
	});
});
