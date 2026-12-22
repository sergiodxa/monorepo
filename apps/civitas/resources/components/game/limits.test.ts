/**
 * The city limits as the page reads them from a world with limits: the territories named in
 * layer order, the dimming painted only beyond the limits, and the holder of a tile outside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";
import { PRESETS } from "~/app/services/simulation/settings";

import { holderOf, limitsPixels } from "./limits";
import { applyChanges, cityCenter, createView } from "./view";

/** A view of a 512-tile world whose city holds only its start area. */
function limited() {
	return createView(
		Simulation.create({
			seed: "limits",
			width: 512,
			height: 512,
			settings: PRESETS.realistic,
		}).snapshot(),
	);
}

/** The first tile on `row` the territory layer gives to `index`. */
function firstOn(view: ReturnType<typeof limited>, row: number, index: number) {
	for (let x = 0; x < view.width; x++) {
		if (view.layers.territory.get({ x, y: row }) === index) return { x, y: row };
	}
	throw new Error(`No tile of territory ${index} on row ${row}`);
}

describe("city limits", () => {
	test("names the city first and the province after it, in the layer's order", () => {
		let view = limited();
		expect(view.limits?.[0]?.id).toBe("t-ar-caba");
		expect(view.limits!.length).toBeGreaterThan(1);
	});

	test("dims land beyond the limits, darker on the band touching the city, and clears the city", () => {
		let view = limited();
		let city = firstOn(view, view.height / 2, 0);
		let alpha = (tile: { x: number; y: number }) =>
			limitsPixels(view)[(tile.y * view.width + tile.x) * 4 + 3];
		expect(alpha(city)).toBe(0);
		expect(alpha({ x: city.x - 1, y: city.y })).toBe(170);
		expect(alpha({ x: 0, y: 0 })).toBe(107);
	});

	test("says who holds a tile beyond the limits, and nobody inside them", () => {
		let view = limited();
		let city = firstOn(view, view.height / 2, 0);
		expect(holderOf(view, city)).toBeNull();
		expect(holderOf(view, firstOn(view, view.height / 2, 1))).toBe(view.limits![1]!.name);
		expect(holderOf(view, { x: 0, y: 0 })).toBe("Conurbano Norte");
	});

	test("repaints when a tile changes hands", () => {
		let view = limited();
		applyChanges(view, [{ type: "tiles", layer: "territory", tiles: [{ x: 0, y: 0, value: 0 }] }]);
		expect(view.limitsRevision).toBe(1);
		expect(holderOf(view, { x: 0, y: 0 })).toBeNull();
	});

	test("frames the city's own buildings, leaving out one beyond the limits", () => {
		let view = limited();
		let inside = firstOn(view, view.height / 2, 0);
		let building = (id: string, at: { x: number; y: number }) => ({
			id,
			type: "waterPump",
			...at,
			width: 2,
			height: 2,
			owner: view.treasury,
			status: "operating" as const,
			network: null,
			connected: false,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		});
		view.buildings.clear();
		view.buildings.set("town", building("town", inside));
		view.buildings.set("far-pump", building("far-pump", { x: 0, y: view.height - 2 }));
		expect(cityCenter(view)).toEqual({ x: inside.x + 1, y: inside.y + 1 });
	});

	test("frames the city's own land before anything stands on it", () => {
		let view = limited();
		view.buildings.clear();
		let center = cityCenter(view);
		expect(view.layers.territory.get({ x: Math.floor(center.x), y: Math.floor(center.y) })).toBe(0);
	});

	test("leaves an open world without limits", () => {
		let view = createView(Simulation.create({ seed: "open", width: 48, height: 32 }).snapshot());
		expect(view.limits).toBeNull();
		expect(holderOf(view, { x: 0, y: 0 })).toBeNull();
	});
});
