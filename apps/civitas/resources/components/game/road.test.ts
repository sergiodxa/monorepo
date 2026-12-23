/**
 * Reading the road inspector's forms: each button makes its command, tolls reach the engine in
 * centavos, and a real engine accepts an upgrade the page sends and reports the new design back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";

import { localeFor } from "./language";
import { loadColor, readRoadCommand, roadLoad, streetTitle } from "./road";
import { applyChanges, createView } from "./view";

/** A form holding the given fields. */
function form(fields: Record<string, string>): FormData {
	let data = new FormData();
	for (let [name, value] of Object.entries(fields)) data.set(name, value);
	return data;
}

test("sends tolls in centavos and clears them with null", () => {
	let toll = readRoadCommand(form({ segment: "s-1", car: "1.5", truck: "4" }), "toll", "g-1");
	let clear = readRoadCommand(form({ segment: "s-1" }), "clear-toll", "g-1");

	expect(toll).toEqual({
		type: "set-road-toll",
		actor: "g-1",
		segment: "s-1",
		toll: { car: 150, truck: 400 },
	});
	expect(clear).toEqual({ type: "set-road-toll", actor: "g-1", segment: "s-1", toll: null });
	expect(readRoadCommand(form({ segment: "s-1" }), "explode", "g-1")).toBeNull();
});

test("upgrades a street the player built and mirrors the new design", () => {
	let simulation = Simulation.create({ seed: "road-test", width: 48, height: 32 });
	let view = createView(simulation.snapshot());
	let player = view.player;
	let built = simulation.execute({
		type: "build-road",
		actor: player,
		from: { x: 20, y: 6 },
		to: { x: 20, y: 12 },
	});
	applyChanges(view, simulation.takeChanges());
	let segment = Object.values(view.roads.segments).find(
		(entry) => entry.owner !== "" && entry.design === "street-2",
	);

	expect(built.status).toBe("success");
	expect(segment).toBeDefined();
	if (segment === undefined) return;
	let command = readRoadCommand(
		form({ segment: segment.id, design: "avenue-4" }),
		"upgrade",
		player,
	);
	if (command === null) throw new Error("no command");
	let upgraded = simulation.execute(command);
	applyChanges(view, simulation.takeChanges());

	expect(upgraded.status).toBe("success");
	expect(view.roads.segments[segment.id]?.design).toBe("avenue-4");
});

test("measures a segment's peak flow against its design's capacity", () => {
	let street = { id: "s-1", from: "n-1", to: "n-2", via: [], design: "street-2", owner: "g-1" };
	let half = { ...street, structure: "surface", flow: 400 } as never;
	let jammed = { ...street, structure: "surface", flow: 1000 } as never;
	let unknown = { ...street, design: "maglev", structure: "surface", flow: 1000 } as never;

	expect(roadLoad(half)).toBe(0.5);
	expect(loadColor(roadLoad(half))).toBe("#46a758");
	expect(loadColor(roadLoad(jammed))).toBe("#e5484d");
	expect(roadLoad(unknown)).toBe(0);
});

test("names a whole stretch, trimming the name, and sends an empty one to go back to the number", () => {
	let fields = { segment: "s-1", segments: "s-1,s-2,s-3", name: "  Rivadavia " };

	expect(readRoadCommand(form(fields), "name-street", "g-city")).toEqual({
		type: "name-street",
		actor: "g-city",
		segments: ["s-1", "s-2", "s-3"],
		name: "Rivadavia",
	});
	expect(readRoadCommand(form({ ...fields, name: "" }), "name-street", "g-city")).toMatchObject({
		name: "",
	});
});

test("titles a street by its kind and number, with its name when it has one", () => {
	let spanish = localeFor("es");
	let english = localeFor("en");

	expect(streetTitle(spanish, { street: "eo-5", design: "street-2" })).toBe("Calle EO5");
	expect(streetTitle(spanish, { street: "ns-10a", design: "avenue-4", name: "Rivadavia" })).toBe(
		"Avenida NS10A - Rivadavia",
	);
	expect(streetTitle(english, { street: "eo-5", design: "street-2" })).toMatch(/5$/);
	expect(streetTitle(spanish, { street: "", design: "street-2" })).toBeNull();
});
