/**
 * Public buildings' drawings, recorded call by call: every public type has one of its own, no two look the
 * same, a work on a bank faces the water, and each stays cheap and within the canvas calls a picture outside
 * the map can record.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { BUILDING_TYPES, RESERVOIR_TYPE, ROAD, TERRAIN } from "~/app/services/simulation/catalog";
import { Simulation } from "~/app/services/simulation/engine";

import type { WorldView } from "./view";

import { drawPublicArt, drawPublicShadow, isPublicArt, waterSide } from "./public-art";
import { createView } from "./view";

/** The categories whose every type is a public building with a drawing of its own. */
const PUBLIC = new Set(["education", "health", "power", "transport", "waste", "water"]);

/** Every such type but the reservoir, which the map draws by its water level. */
const TYPES = Object.values(BUILDING_TYPES).filter(
	({ category, id }) => PUBLIC.has(category) && id !== RESERVOIR_TYPE,
);

/** The canvas calls the drawings may use. */
const CALLS: ReadonlySet<string> = new Set([
	"arc",
	"beginPath",
	"clip",
	"closePath",
	"fill",
	"fillRect",
	"lineTo",
	"moveTo",
	"rect",
	"restore",
	"rotate",
	"roundRect",
	"save",
	"setLineDash",
	"stroke",
	"strokeRect",
	"translate",
]);

/** The state the drawings may set. */
const STATE: ReadonlySet<string> = new Set(["fillStyle", "lineWidth", "strokeStyle"]);

/** A canvas that writes down what is asked of it and refuses, by name, anything past the plain calls. */
function recorder(): { context: CanvasRenderingContext2D; calls: string[] } {
	let calls: string[] = [];
	let context = new Proxy({} as Record<string, unknown>, {
		get(state, name) {
			let key = String(name);
			if (STATE.has(key)) return state[key];
			if (!CALLS.has(key)) throw new Error(`the drawing used ${key}`);
			return (...values: unknown[]) => {
				if (values.some((value) => typeof value === "number" && !Number.isFinite(value))) {
					throw new Error(`${key} took ${values.join(", ")}`);
				}
				calls.push(`${key}(${values.join(",")})`);
			};
		},
		set(state, name, value) {
			let key = String(name);
			if (!STATE.has(key)) throw new Error(`the drawing set ${key}`);
			state[key] = value;
			calls.push(`${key}=${String(value)}`);
			return true;
		},
	});
	return { context: context as unknown as CanvasRenderingContext2D, calls };
}

/** Dry, roadless ground with room for a small building. */
function meadow(): WorldView {
	let view = createView(Simulation.create({ seed: "bank", width: 12, height: 12 }).snapshot());
	for (let y = 0; y < 12; y++) {
		for (let x = 0; x < 12; x++) {
			view.layers.terrain.set({ x, y }, TERRAIN.grass);
			view.layers.transport.set({ x, y }, ROAD.none);
		}
	}
	return view;
}

/** An operating building of `type`, which every one shares an id with so only the type tells them apart. */
function built(type: string): Building {
	let { width, height } = BUILDING_TYPES[type]!;
	return { id: "one", type, x: 4, y: 4, width, height, status: "operating" } as Building;
}

/** What drawing `type` at `zoom` asks of the canvas. */
function drawn(type: string, zoom: number, view = meadow()): string[] {
	let { context, calls } = recorder();
	let building = built(type);
	let box = { x: 0, y: 0, width: building.width * zoom, height: building.height * zoom };
	drawPublicShadow(context, view, building, box);
	drawPublicArt(context, view, building, box);
	return calls;
}

describe("public buildings", () => {
	test("every public type has a drawing of its own", () => {
		expect(TYPES.filter(({ id }) => !isPublicArt(id)).map(({ id }) => id)).toEqual([]);
	});

	test("no two types share a drawing", () => {
		let drawings = new Map<string, string>();
		let shared = TYPES.flatMap(({ id }) => {
			let { width, height } = BUILDING_TYPES[id]!;
			let key = `${width}x${height} ${drawn(id, 24).join(";")}`;
			let twin = drawings.get(key);
			drawings.set(key, id);
			return twin === undefined ? [] : [`${id} = ${twin}`];
		});
		expect(shared).toEqual([]);
	});

	test("a drawing is the same on every frame", () => {
		for (let { id } of TYPES) expect(drawn(id, 24), id).toEqual(drawn(id, 24));
	});

	test("zoomed out, where many are in sight, even the largest takes few fills and strokes", () => {
		let paints = (calls: string[]) =>
			calls.filter((call) => /^(fill|stroke|fillRect|strokeRect)\(/.test(call)).length;
		for (let { id } of TYPES) expect(paints(drawn(id, 8)), id).toBeLessThan(450);
	});

	test("a work on a bank faces the side its water is on, in that water's colour", () => {
		let view = meadow();
		for (let y = 0; y < 12; y++) view.layers.terrain.set({ x: 6, y }, TERRAIN.water);
		for (let y = 0; y < 12; y++) view.layers.elevation.set({ x: 6, y }, 9);
		expect(waterSide(view, built("sewageOutfall"))).toEqual({
			side: "east",
			color: "rgb(92, 156, 218)",
		});
	});

	test("a work with no water beside it turns its back to the street", () => {
		let view = meadow();
		for (let x = 0; x < 12; x++) view.layers.transport.set({ x, y: 6 }, ROAD.street);
		expect(waterSide(view, built("riverBarrier")).side).toBe("north");
	});

	test("a picture with no terrain still draws a work on a bank", () => {
		let { transport } = meadow().layers;
		let view = { tileSizeMeters: 10, layers: { transport } } as unknown as WorldView;
		expect(drawn("sewageOutfall", 40, view).length).toBeGreaterThan(20);
	});
});
