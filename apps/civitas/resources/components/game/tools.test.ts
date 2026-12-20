/**
 * Each tool turns a pointer gesture into the command the worker validates, and a refused
 * command still names the tiles it aimed at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { commandFor, isDragTool, plannedTiles, rejectionText } from "./tools";

describe("commandFor", () => {
	test("inspecting makes no command", () => {
		expect(commandFor("inspect", "g", { x: 1, y: 1 }, { x: 2, y: 2 })).toBeNull();
	});

	test("a road runs from where the drag started to the pointer", () => {
		expect(commandFor("road", "g", { x: 1, y: 1 }, { x: 5, y: 1 })).toEqual({
			type: "build-road",
			actor: "g",
			from: { x: 1, y: 1 },
			to: { x: 5, y: 1 },
		});
	});

	test("zoning covers the dragged rectangle in either direction", () => {
		expect(commandFor("zone:industrial", "g", { x: 6, y: 4 }, { x: 3, y: 2 })).toEqual({
			type: "zone",
			actor: "g",
			zone: "industrial",
			area: { x: 3, y: 2, width: 4, height: 3 },
		});
	});

	test("a building is centered on the pointer", () => {
		expect(commandFor("build:clinic", "g", { x: 0, y: 0 }, { x: 10, y: 10 })).toMatchObject({
			type: "place-building",
			building: "clinic",
			x: 9,
			y: 9,
		});
	});

	test("grading levels the dragged rectangle to the given height", () => {
		expect(commandFor("grade", "g", { x: 4, y: 4 }, { x: 2, y: 5 }, 14)).toEqual({
			type: "grade",
			actor: "g",
			area: { x: 2, y: 4, width: 3, height: 2 },
			elevation: 14,
		});
	});

	test("an unknown building type makes no command", () => {
		expect(commandFor("build:castle", "g", { x: 0, y: 0 }, { x: 1, y: 1 })).toBeNull();
	});
});

describe("plannedTiles", () => {
	test("covers a building's whole footprint", () => {
		let command = commandFor("build:school", "g", { x: 0, y: 0 }, { x: 5, y: 5 });
		if (command === null) throw new Error("no command");

		expect(plannedTiles(command)).toHaveLength(12);
	});

	test("follows a road's L-shaped path", () => {
		let tiles = plannedTiles({
			type: "build-road",
			actor: "g",
			from: { x: 0, y: 0 },
			to: { x: 2, y: 1 },
		});

		expect(tiles).toEqual([
			{ x: 0, y: 0 },
			{ x: 1, y: 0 },
			{ x: 2, y: 0 },
			{ x: 2, y: 1 },
		]);
	});
});

describe("rejectionText", () => {
	test("says what to do about uneven ground, keeping the engine's detail", () => {
		expect(rejectionText({ code: "uneven-ground", message: "Slope of 6 m" })).toBe(
			"The ground is too uneven here: grade it level first. (Slope of 6 m)",
		);
	});

	test("passes other refusals through as the engine wrote them", () => {
		expect(rejectionText({ code: "occupied", message: "A road runs through 4,4" })).toBe(
			"A road runs through 4,4",
		);
	});
});

test("roads, grading and zones drag, buildings and demolition click", () => {
	expect(isDragTool("road")).toBe(true);
	expect(isDragTool("grade")).toBe(true);
	expect(isDragTool("zone:none")).toBe(true);
	expect(isDragTool("build:park")).toBe(false);
	expect(isDragTool("demolish")).toBe(false);
});
