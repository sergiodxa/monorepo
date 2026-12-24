/**
 * Buildings drawn from above on a real canvas: a small town of houses, shops, a factory and a
 * park reads as roofs, yards and trees once a tile is large enough, as plain category fills
 * zoomed out, and with its letters back in the zone view.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { ROAD, TERRAIN, VEGETATION, ZONE } from "~/app/services/simulation/catalog";
import { Simulation } from "~/app/services/simulation/engine";

import type { Overlays } from "./renderer";
import type { WorldView } from "./view";

import {
	ART_MIN_ZOOM,
	AWNINGS,
	HOUSE_ROOFS,
	PARK_EDGE,
	blockMasses,
	infillFor,
	massesOf,
} from "./building-art";
import { faceLight, streetSide, variant } from "./drawing";
import { drawScene } from "./renderer";
import { createView } from "./view";

/** An operating, served building of `type` at `x`,`y`. */
function built(id: string, type: string, x: number, y: number, size: number): Building {
	return {
		id,
		type,
		x,
		y,
		width: size,
		height: size,
		owner: "a-city",
		status: "operating",
		network: null,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers: 0,
	};
}

/**
 * A small town on 28 × 20 tiles of flat grass: a high street crossed by a side street, houses facing both
 * sides, two shops at the corner, a factory and a workshop past it, a park and a wood.
 */
export function smallTown(): WorldView {
	let view = createView(
		Simulation.create({ seed: "small-town", width: 28, height: 20 }).snapshot(),
	);
	for (let y = 0; y < 20; y++) {
		for (let x = 0; x < 28; x++) {
			view.layers.vegetation.set({ x, y }, VEGETATION.none);
			view.layers.terrain.set({ x, y }, TERRAIN.grass);
			view.layers.elevation.set({ x, y }, 12);
			view.layers.transport.set({ x, y }, ROAD.none);
			if (y === 8 || x === 13) view.layers.transport.set({ x, y }, ROAD.street);
		}
	}
	for (let x = 0; x < 13; x++) view.layers.transport.set({ x, y: 8 }, ROAD.avenue);
	for (let [x, y] of [
		[1, 15],
		[2, 16],
		[3, 14],
		[4, 17],
		[5, 15],
		[6, 18],
		[2, 18],
		[8, 17],
		[9, 15],
		[10, 18],
		[7, 14],
		[11, 16],
		[0, 17],
		[25, 2],
		[26, 4],
		[24, 5],
	] as const) {
		view.layers.vegetation.set({ x, y }, VEGETATION.trees);
	}
	let buildings = [
		...[1, 3, 5, 7, 9].map((x, index) => built(`house-n${index}`, "house", x, 6, 2)),
		...[1, 3, 5].map((x, index) => built(`house-s${index}`, "house", x, 9, 2)),
		...[15, 17, 19].map((x, index) => built(`house-e${index}`, "house", x, 2, 2)),
		built("shop-1", "shop", 11, 6, 2),
		built("shop-2", "shop", 14, 6, 2),
		built("park-1", "park", 8, 9, 2),
		built("park-2", "park", 10, 9, 2),
		built("factory-1", "factory", 15, 9, 4),
		built("workshop-1", "workshop", 20, 9, 3),
	];
	for (let building of buildings) view.buildings.set(building.id, building);
	return view;
}

/** No overlay on. */
const PLAIN: Overlays = { electricity: false, water: false, zoning: false };

/** Draws the town at `zoom` and returns the canvas. */
function draw(view: WorldView, zoom: number, overlays: Overlays = PLAIN): HTMLCanvasElement {
	let canvas = document.createElement("canvas");
	canvas.width = 28 * zoom;
	canvas.height = 20 * zoom;
	let context = canvas.getContext("2d")!;
	drawScene(context, {
		view,
		camera: { x: 0, y: 0, zoom },
		viewport: { width: canvas.width, height: canvas.height },
		overlays,
		selection: null,
		ghost: null,
	});
	return canvas;
}

/** The colour at a world point, as `#rrggbb`. */
function colorAt(canvas: HTMLCanvasElement, zoom: number, x: number, y: number): string {
	let [r, g, b] = canvas.getContext("2d")!.getImageData(x * zoom, y * zoom, 1, 1).data;
	return `#${[r, g, b].map((channel) => channel!.toString(16).padStart(2, "0")).join("")}`;
}

/** Every colour drawn inside a world rectangle, as `#rrggbb`. */
function colorsIn(
	canvas: HTMLCanvasElement,
	zoom: number,
	area: { x: number; y: number; width: number; height: number },
): Set<string> {
	let { data } = canvas
		.getContext("2d")!
		.getImageData(area.x * zoom, area.y * zoom, area.width * zoom, area.height * zoom);
	let colors = new Set<string>();
	for (let at = 0; at < data.length; at += 4) {
		colors.add(
			`#${[data[at]!, data[at + 1]!, data[at + 2]!].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`,
		);
	}
	return colors;
}

/** How many pixels inside a world rectangle are exactly `color`. */
function countOf(
	canvas: HTMLCanvasElement,
	zoom: number,
	area: { x: number; y: number; width: number; height: number },
	color: string,
): number {
	let { data } = canvas
		.getContext("2d")!
		.getImageData(
			Math.round(area.x * zoom),
			Math.round(area.y * zoom),
			Math.max(1, Math.round(area.width * zoom)),
			Math.round(area.height * zoom),
		);
	let [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
	let count = 0;
	for (let at = 0; at < data.length; at += 4) {
		if (data[at] === r && data[at + 1] === g && data[at + 2] === b) count++;
	}
	return count;
}

describe("building art", () => {
	test("draws the block green as a mown lawn with trees, never as bare zone colour", () => {
		let area = { x: 23, y: 14, width: 4, height: 4 };
		let zoned = smallTown();
		for (let y = area.y; y < area.y + area.height; y++) {
			for (let x = area.x; x < area.x + area.width; x++) {
				zoned.layers.zoning.set({ x, y }, ZONE.residential);
			}
		}
		let bare = colorsIn(draw(zoned, 20), 20, area);
		zoned.blockGreen = [];
		for (let y = area.y; y < area.y + area.height; y++) {
			for (let x = area.x; x < area.x + area.width; x++) zoned.blockGreen.push(y * 28 + x);
		}
		let green = colorsIn(draw(zoned, 20), 20, area);

		expect(bare.has("#a8ca72")).toBe(false);
		expect(green.has("#a8ca72")).toBe(true);
		expect(green.has("#4f8a39")).toBe(true);
	});

	test("a house faces its street, and keeps its roof from frame to frame", () => {
		let view = smallTown();
		expect(streetSide(view, view.buildings.get("house-n0")!)).toBe("south");
		expect(streetSide(view, view.buildings.get("house-s0")!)).toBe("north");
		expect(streetSide(view, view.buildings.get("shop-2")!)).toBe("south");
		expect(variant("house-n0", 4)).toBe(variant("house-n0", 4));
	});

	test("close up, every house is a roof from the house palette; zoomed out it is its category's fill", () => {
		let view = smallTown();
		let near = draw(view, 28);
		let palette = HOUSE_ROOFS.flat();
		for (let building of view.buildings.values()) {
			if (building.type !== "house") continue;
			let drawn = colorsIn(near, 28, { x: building.x, y: building.y, width: 2, height: 2 });
			expect(
				palette.some((color) => drawn.has(color)),
				building.id,
			).toBe(true);
		}

		let far = draw(view, ART_MIN_ZOOM - 2);
		expect(colorAt(far, ART_MIN_ZOOM - 2, 2, 7)).toBe("#2f9e44");
	});

	test("each shop front carries an awning from the shop palette", () => {
		let view = smallTown();
		let near = draw(view, 28);
		for (let id of ["shop-1", "shop-2"]) {
			let shop = view.buildings.get(id)!;
			let drawn = colorsIn(near, 28, { x: shop.x, y: shop.y, width: 2, height: 2 });
			expect(
				AWNINGS.some((color) => drawn.has(color)),
				id,
			).toBe(true);
		}
	});

	test("the same town draws the same pixels twice, so variety never flickers", () => {
		let first = draw(smallTown(), 20).getContext("2d")!.getImageData(0, 0, 560, 400).data;
		let second = draw(smallTown(), 20).getContext("2d")!.getImageData(0, 0, 560, 400).data;
		expect(first.every((value, at) => value === second[at])).toBe(true);
	});

	test("neighbouring parks read as one park, edged only where the park ends", () => {
		let near = draw(smallTown(), 28);
		let edge = PARK_EDGE;
		expect(countOf(near, 28, { x: 8, y: 9.2, width: 0.06, height: 1.6 }, edge)).toBeGreaterThan(0);
		expect(countOf(near, 28, { x: 9.93, y: 9.2, width: 0.14, height: 1.6 }, edge)).toBe(0);
	});

	test("a roof slope facing the sun is lit and the one facing away is in shade, however the lot turns", () => {
		expect(faceLight({ x: 0, y: -1 }, 0)).toBe(0);
		expect(faceLight({ x: 0, y: 1 }, 0)).toBe(2);
		expect(faceLight({ x: 0, y: -1 }, Math.PI)).toBe(2);
		expect(faceLight({ x: 1, y: 0 }, Math.PI / 2)).toBe(2);
		expect(faceLight({ x: 0.8, y: -1 }, 0)).toBe(1);
	});
	test("a tall block stands on a podium with its tower as tall as the building, in a plan of its own", () => {
		let plans = new Set<string>();
		for (let index = 0; index < 40; index++) {
			let masses = blockMasses(`tower-${index}`, 35);
			expect(masses[0]!.floors).toBe(4);
			expect(Math.max(...masses.map((item) => item.floors))).toBe(35);
			expect(blockMasses(`tower-${index}`, 35)).toEqual(masses);
			plans.add(masses.map((item) => `${item.width}x${item.height}`).join(" "));
		}
		expect(plans.size).toBeGreaterThanOrEqual(4);
		for (let index = 0; index < 20; index++) {
			let low = blockMasses(`flats-${index}`, 3);
			expect(low.every((item) => item.floors === 3)).toBe(true);
		}
	});

	test("a low factory keeps its short shadow; a vertical factory stands tall over its shed", () => {
		expect(massesOf(built("f", "factory", 0, 0, 4))).toBeNull();
		let masses = massesOf(built("v", "verticalFactory", 0, 0, 4))!;
		expect(masses.map((item) => item.floors)).toEqual([2, 12]);
		expect(masses[1]!.width * masses[1]!.height).toBeLessThan(masses[0]!.width * masses[0]!.height);
	});

	test("empty ground inside a block takes after what stands around it", () => {
		expect(infillFor(["residential", "residential", "commercial"], 3, 4)).toBe("lawn");
		expect(["plaza", "parking"]).toContain(infillFor(["commercial", "mixed"], 3, 4));
		expect(["yard", "parking"]).toContain(infillFor(["industrial"], 3, 4));
		expect(infillFor([], 3, 4)).toBeNull();
	});
});
