/**
 * Tests for road designs and deck geometry: which structure a deck takes over each tile, the
 * refusals for grade, clearance and occupants, and the length, cost and speed of a segment.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { DeckInput, PathTile } from "./roads";

import {
	classifyTile,
	deckProfile,
	directionCapacity,
	EMBANKMENT_MAX_HEIGHT,
	freeFlowMinutes,
	NAVIGATION_CLEARANCE,
	ROAD_CLEARANCE,
	ROAD_DESIGNS,
	TUNNEL_MIN_COVER,
} from "./roads";

/** The street design, which every catalog must keep under this id. */
function street() {
	let design = ROAD_DESIGNS["street-2"];
	if (design === undefined) throw new Error("street-2 missing");
	return design;
}

/** A deck input over flat ground at `ground` metres, with overrides per tile index. */
function input(
	length: number,
	start: number,
	end: number,
	overrides: Record<number, Partial<PathTile>> = {},
	ground = 10,
): DeckInput {
	return {
		design: street(),
		path: Array.from({ length }, (_, index) => ({ ground, ...overrides[index] })),
		start,
		end,
		tileSizeMeters: 10,
		earthworksPrice: 12,
	};
}

describe("classifyTile", () => {
	test("a deck near the ground follows it", () => {
		expect(classifyTile(10.5, { ground: 10 })).toBe("at-grade");
	});

	test("a deck above the ground stands on fill, then on piers", () => {
		expect(classifyTile(10 + EMBANKMENT_MAX_HEIGHT, { ground: 10 })).toBe("embankment");
		expect(classifyTile(10 + EMBANKMENT_MAX_HEIGHT + 1, { ground: 10 })).toBe("viaduct");
	});

	test("a deck below the ground runs in a cutting, then in a tunnel", () => {
		expect(classifyTile(5, { ground: 10 })).toBe("cutting");
		expect(classifyTile(10 - TUNNEL_MIN_COVER - ROAD_CLEARANCE, { ground: 10 })).toBe("tunnel");
	});

	test("a deck above water is a bridge", () => {
		expect(classifyTile(8, { ground: 0, water: "water" })).toBe("bridge");
	});
});

describe("deckProfile", () => {
	test("a straight deck rises evenly from start to end", () => {
		let result = deckProfile(input(5, 10, 14));
		if (!isSuccess(result)) throw new Error(result.error.code);
		expect(result.data.decks).toEqual([10, 11, 12, 13, 14]);
		expect(result.data.lengthMeters).toBeCloseTo(Math.hypot(40, 4));
	});

	test("a deck steeper than the design allows is refused at its high end", () => {
		let result = deckProfile(input(3, 10, 16));
		expect(isFailure(result) && result.error).toMatchObject({
			code: "exceeds-grade",
			tile: 2,
			measured: 0.3,
			allowed: 0.12,
		});
	});

	test("a bridge over the river needs the clearance of navigable water", () => {
		let low = input(9, 8, 8, { 4: { ground: 0, water: "navigable" } }, 8);
		let lowResult = deckProfile(low);
		expect(isFailure(lowResult) && lowResult.error).toMatchObject({
			code: "insufficient-clearance",
			tile: 4,
			allowed: NAVIGATION_CLEARANCE,
		});
		let high = input(9, 12, 12, { 4: { ground: 0, water: "navigable" } }, 12);
		let highResult = deckProfile(high);
		if (!isSuccess(highResult)) throw new Error(highResult.error.code);
		expect(highResult.data.structures[4]).toBe("bridge");
	});

	test("a viaduct crosses a street with headroom and no junction", () => {
		let result = deckProfile(input(5, 20, 20, { 2: { road: true } }, 10));
		if (!isSuccess(result)) throw new Error(result.error.code);
		expect(result.data.structures).toEqual(["viaduct", "viaduct", "viaduct", "viaduct", "viaduct"]);
	});

	test("an embankment cannot cross a street", () => {
		let result = deckProfile(input(5, 13, 13, { 2: { road: true } }, 10));
		expect(isFailure(result) && result.error).toMatchObject({
			code: "insufficient-clearance",
			tile: 2,
			allowed: ROAD_CLEARANCE,
		});
	});

	test("a viaduct may not pass over a building, and a tunnel may pass under one", () => {
		let over = deckProfile(input(3, 20, 20, { 1: { building: true } }));
		expect(isFailure(over) && over.error.code).toBe("structure-over-building");
		let under = deckProfile(input(3, 20, 20, { 1: { building: true } }, 40));
		if (!isSuccess(under)) throw new Error(under.error.code);
		expect(under.data.structures[1]).toBe("tunnel");
	});

	test("structures cost more than a road at grade, and higher decks more again", () => {
		let cost = (start: number) => {
			let result = deckProfile(input(5, start, start));
			if (!isSuccess(result)) throw new Error(result.error.code);
			return result.data.cost;
		};
		let atGrade = cost(10);
		expect(atGrade).toBe(4 * 10 * 22 * 100);
		expect(cost(25)).toBeGreaterThan(atGrade);
		expect(cost(35)).toBeGreaterThan(cost(25));
	});
});

describe("speed and capacity", () => {
	test("a kilometre of street takes a minute and a half at 40 km/h", () => {
		expect(freeFlowMinutes(street(), 1_000)).toBeCloseTo(1.5);
		expect(freeFlowMinutes(street(), 1_000, 0.5)).toBeCloseTo(3);
	});

	test("capacity is lanes times capacity per lane, lowered by wear", () => {
		let motorway = ROAD_DESIGNS["motorway-6"];
		if (motorway === undefined) throw new Error("motorway-6 missing");
		expect(directionCapacity(motorway)).toBe(5_700);
		expect(directionCapacity(motorway, 0.5)).toBe(2_850);
	});
});
