/**
 * Checks the basemap-free chart arithmetic: the projection's proportions at a latitude, the
 * box that fits a set of points, and a placement that keeps three stops a few hundred metres
 * apart in Lisbon from covering each other's pins or labels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createProjection, estimateLabelWidth, fitBounds, placePins } from "./plotting.js";

/** Lisbon's day stops: Alfama, Tram 28 and Bairro Alto stand within a few hundred metres. */
const LISBON = [
	{ label: "ALFAMA", at: [-9.13, 38.711] },
	{ label: "TRAM 28", at: [-9.142, 38.714] },
	{ label: "SINTRA", at: [-9.38, 38.8] },
	{ label: "CASCAIS", at: [-9.421, 38.697] },
	{ label: "BAIRRO ALTO", at: [-9.145, 38.713] },
] as const;

describe("createProjection", () => {
	test("draws a degree of latitude longer by the middle latitude's secant", () => {
		let projection = createProjection({ west: 0, east: 10, south: 55, north: 65 }, 1000);
		expect(projection.height).toBeCloseTo(2000, -1);
		expect(projection.project([0, 65])).toEqual([0, 0]);
		expect(projection.project([10, 55])[0]).toBe(1000);
	});
});

describe("fitBounds", () => {
	test("holds every point and widens a single point to a sheet", () => {
		expect(fitBounds([[2, 40]], 0.2)).toEqual({ west: 1.9, east: 2.1, south: 39.9, north: 40.1 });
		let bounds = fitBounds(LISBON.map((stop) => stop.at));
		expect(bounds.west).toBe(-9.421);
		expect(bounds.north).toBe(38.8);
	});
});

describe("placePins", () => {
	test("keeps Lisbon's clustered pins and their labels clear of each other", () => {
		let bounds = fitBounds(LISBON.map((stop) => stop.at));
		let projection = createProjection(bounds, 300);
		let radius = 14;
		let lineHeight = 17;
		let pins = LISBON.map((stop) => {
			let [x, y] = projection.project(stop.at);
			return { x: x + 64, y: y + 64, labelWidth: estimateLabelWidth(stop.label, 12) };
		});
		let placed = placePins(pins, { radius, lineHeight, width: 428 });
		for (let a = 0; a < placed.length; a += 1) {
			for (let b = a + 1; b < placed.length; b += 1) {
				let distance = Math.hypot(placed[a]!.x - placed[b]!.x, placed[a]!.y - placed[b]!.y);
				expect(distance).toBeGreaterThanOrEqual(radius * 2);
			}
		}
		let boxes = placed.map((place, index) => {
			let width = pins[index]!.labelWidth;
			let left = place.anchor === "start" ? place.labelX : place.labelX - width;
			return {
				left,
				right: left + width,
				top: place.labelY - lineHeight / 2,
				bottom: place.labelY + lineHeight / 2,
			};
		});
		for (let a = 0; a < boxes.length; a += 1) {
			for (let b = a + 1; b < boxes.length; b += 1) {
				let [one, two] = [boxes[a]!, boxes[b]!];
				let apart =
					one.right <= two.left + 0.5 ||
					two.right <= one.left + 0.5 ||
					one.bottom <= two.top + 0.5 ||
					two.bottom <= one.top + 0.5;
				expect(apart).toBe(true);
			}
		}
		expect(placed.some((place) => place.moved)).toBe(true);
		expect(placed[2]!.moved).toBe(false);
	});

	test("leaves pins that stand apart where they are, labels on their own line", () => {
		let placed = placePins(
			[
				{ x: 50, y: 50, labelWidth: 40 },
				{ x: 350, y: 250, labelWidth: 40 },
			],
			{ radius: 14, lineHeight: 17, width: 400 },
		);
		expect(placed.map((place) => [place.moved, place.shifted, place.anchor])).toEqual([
			[false, false, "start"],
			[false, false, "end"],
		]);
	});
});
