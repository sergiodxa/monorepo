/**
 * A phone shows the game and its status large enough to play on, and a computer keeps whole pixels and
 * a whole room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DETAIL } from "~/resources/art/sprite";

import type { Device } from "./fit";

import { farther, fitGame } from "./fit";

/** A phone held one way or the other. */
function phoneOf(phone: Device["phone"], density = 3): Device {
	return { density, hasFingers: true, phone };
}

/** The CSS pixels a unit of the game takes. */
function unitOf(box: { width: number; height: number }, device: Device): number {
	return fitGame(box, device).pixel * DETAIL;
}

describe("a computer", () => {
	let device: Device = { density: 2, hasFingers: false, phone: null };

	test.each([
		[1280, 800, 4],
		[1440, 900, 4],
		[1920, 1080, 5],
	])("of %i by %i shows at least a room, with whole pixels", (width, height, unit) => {
		let fit = fitGame({ width, height }, device);
		expect(fit.pixel * DETAIL).toBe(unit);
		expect(fit.visible).toBeGreaterThanOrEqual(320);
		expect(fit.height).toBeGreaterThanOrEqual(192);
		expect(fit.hud).toEqual({ shape: "wide", unit });
	});

	test("shrinks a room to a window smaller than one", () => {
		expect(fitGame({ width: 300, height: 700 }, device).visible).toBe(320);
	});
});

describe("a phone", () => {
	test.each([
		[390, 586, 3],
		[375, 295, 2],
		[320, 310, 2],
	])("held upright with %i by %i for the game looks closer", (width, height, density) => {
		let device = phoneOf("upright", density);
		expect(unitOf({ width, height }, device)).toBeGreaterThanOrEqual(2);
		expect(unitOf({ width, height }, device)).toBeLessThan(2.5);
	});

	test("held sideways shows a whole room to its edge", () => {
		let fit = fitGame({ width: 844, height: 390 }, phoneOf("sideways"));
		expect(fit.pixel * DETAIL * 192).toBeCloseTo(390, 0);
		expect(fit.visible).toBeGreaterThanOrEqual(320);
	});

	test.each([
		["sideways", 844, 390, 3],
		["sideways", 667, 375, 2],
		["upright", 390, 586, 3],
		["upright", 375, 409, 2],
	] as const)(
		"held %s in %i by %i has a larger status, with whole pixels",
		(hold, width, height, density) => {
			let { hud } = fitGame({ width, height }, phoneOf(hold, density));
			expect(hud.unit).toBeGreaterThan(2.6);
			expect(hud.unit).toBeLessThanOrEqual(3.4);
			expect(((hud.unit / DETAIL) * density) % 1).toBeCloseTo(0);
		},
	);

	test("too short leaves more of the game in sight than its status covers", () => {
		expect(fitGame({ width: 756, height: 272 }, phoneOf("sideways", 2)).hud.unit).toBe(2);
		expect(fitGame({ width: 375, height: 295 }, phoneOf("upright", 2)).hud.unit).toBe(2);
	});
});

test("a tablet fills its screen, and its status goes with the game", () => {
	let { hud, pixel, visible } = fitGame({ width: 820, height: 1000 }, phoneOf(null, 2));
	expect(visible).toBe(320);
	expect(hud).toEqual({ shape: "wide", unit: pixel * DETAIL });
});

describe("a place seen from farther away", () => {
	test.each([
		[1280, 768, 1],
		[960, 672, 1],
		[1180, 820, 2],
		[1440, 900, 2],
	])(
		"shows from a third to a half more in %i by %i, with the same status",
		(width, height, density) => {
			let near = fitGame({ width, height }, phoneOf(null, density));
			let far = farther(near, density);
			expect(far.hud).toEqual(near.hud);
			expect(far.visible / near.visible).toBeGreaterThan(1.2);
			expect(far.visible / near.visible).toBeLessThan(1.6);
			expect(far.visible * far.pixel * DETAIL).toBeCloseTo(near.visible * near.pixel * DETAIL, -1);
		},
	);
});
