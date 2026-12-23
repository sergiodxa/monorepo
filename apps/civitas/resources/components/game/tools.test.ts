/**
 * Each tool turns a pointer gesture into the command the worker validates, and a refused
 * command still names the tiles it aimed at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DENSITIES } from "~/app/services/simulation/catalog";

import { commandFor, densityFor, isDragTool, plannedTiles, shapingOf, withDensity } from "./tools";

describe("commandFor", () => {
	test("dredges the river between the drag's two columns, as the player dragged them", () => {
		expect(isDragTool("dredge")).toBe(true);
		expect(commandFor("dredge", "g", { x: 40, y: 12 }, { x: 31, y: 30 })).toEqual({
			type: "dredge-river",
			actor: "g",
			from: 40,
			to: 31,
		});
	});

	test("marks out a reservoir over the dragged rectangle, which the ghost covers", () => {
		let command = commandFor("reservoir", "g", { x: 6, y: 4 }, { x: 3, y: 2 });
		expect(command).toEqual({
			type: "build-reservoir",
			actor: "g",
			area: { x: 3, y: 2, width: 4, height: 3 },
		});
		expect(isDragTool("reservoir")).toBe(true);
		expect(plannedTiles(command!)).toHaveLength(12);
	});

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

	test("the ground tool levels the dragged rectangle to the given height", () => {
		let level = { mode: "level", elevation: 14 } as const;
		expect(commandFor("grade", "g", { x: 4, y: 4 }, { x: 2, y: 5 }, level)).toEqual({
			type: "shape-ground",
			actor: "g",
			area: { x: 2, y: 4, width: 3, height: 2 },
			mode: "level",
			elevation: 14,
		});
	});

	test("the ground tool raises, lowers or flattens the rectangle without a height", () => {
		let raise = { mode: "raise", elevation: 14 } as const;
		expect(commandFor("grade", "g", { x: 2, y: 4 }, { x: 2, y: 4 }, raise)).toEqual({
			type: "shape-ground",
			actor: "g",
			area: { x: 2, y: 4, width: 1, height: 1 },
			mode: "raise",
		});
	});

	test("the ground tool names a retaining wall, and leaves the engine's slope unnamed", () => {
		let walled = { mode: "raise", elevation: 14, edge: "wall" } as const;
		expect(commandFor("grade", "g", { x: 2, y: 4 }, { x: 2, y: 4 }, walled)).toEqual({
			type: "shape-ground",
			actor: "g",
			area: { x: 2, y: 4, width: 1, height: 1 },
			mode: "raise",
			edge: "wall",
		});
		let sloped = { mode: "raise", elevation: 14, edge: "slope" } as const;
		expect(commandFor("grade", "g", { x: 2, y: 4 }, { x: 2, y: 4 }, sloped)).not.toHaveProperty(
			"edge",
		);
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

test("roads, grading and zones drag, buildings and demolition click", () => {
	expect(isDragTool("road")).toBe(true);
	expect(isDragTool("grade")).toBe(true);
	expect(isDragTool("zone:none")).toBe(true);
	expect(isDragTool("build:park")).toBe(false);
	expect(isDragTool("demolish")).toBe(false);
});

describe("withDensity", () => {
	test("zones at the picked tier, or the highest below it that the zone takes", () => {
		let area = { x: 0, y: 0, width: 2, height: 2 };
		let homes = { type: "zone", actor: "a", zone: "residential", area } as const;
		let industry = { ...homes, zone: "industrial" } as const;
		let unzone = { ...homes, zone: "none" } as const;

		expect(withDensity(homes, "skyscraper", DENSITIES)).toEqual({
			...homes,
			density: "skyscraper",
		});
		expect(withDensity(industry, "skyscraper", DENSITIES)).toEqual({
			...industry,
			density: "high",
		});
		expect(withDensity(industry, "medium", DENSITIES)).toEqual({ ...industry, density: "medium" });
		expect(withDensity(unzone, "high", DENSITIES)).toEqual(unzone);
		expect(densityFor("industrial", "skyscraper", DENSITIES)).toBe("high");
		expect(densityFor("none", "skyscraper", DENSITIES)).toBeUndefined();
	});
});

describe("shapingOf", () => {
	test("tints the latest preview while dragging the ground tool, and nothing under other tools", () => {
		let summary = {
			slope: [],
			raised: [{ x: 1, y: 1 }],
			lowered: [],
			blocked: [],
			cut: 0,
			fill: 4,
			reclaimed: 0,
			relaid: 0,
		};

		expect(shapingOf("grade", { summary })).toBe(summary);
		expect(shapingOf("grade", null)).toBeNull();
		expect(shapingOf("road", { summary })).toBeNull();
	});
});
