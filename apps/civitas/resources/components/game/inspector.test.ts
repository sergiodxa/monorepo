/**
 * The inspector names what stands on a tile the way a player reads it: the building first, by
 * its kind, with the bare tile's street and trees listed only where no building stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";

import { inspect } from "./inspector";
import { localeFor } from "./language";
import { createView } from "./view";

const ENGLISH = localeFor("en");

/** A fresh view with one operating house on tiles 10–11, 4–5. */
function viewWithHouse() {
	let view = createView(
		Simulation.create({ seed: "inspector-test", width: 48, height: 32 }).snapshot(),
	);
	view.buildings.clear();
	view.buildings.set("b-347", {
		id: "b-347",
		type: "house",
		x: 10,
		y: 4,
		width: 2,
		height: 2,
		owner: "a-city",
		status: "operating",
		network: null,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 3,
		workers: 0,
	});
	return view;
}

describe("inspect", () => {
	test("leads with the building's kind and leaves its id and the bare tile's rows out", () => {
		let facts = inspect(ENGLISH, viewWithHouse(), { x: 10, y: 4 });
		let labels = facts.map(([label]) => label);

		expect(facts[0]).toEqual([ENGLISH.t("inspector.building"), "Detached house"]);
		expect(facts.some(([, value]) => value.includes("b-347"))).toBe(false);
		expect(labels).not.toContain(ENGLISH.t("inspector.road"));
		expect(labels).not.toContain(ENGLISH.t("inspector.trees"));
		expect(labels).toContain(ENGLISH.t("inspector.tile"));
	});

	test("lists the street and trees of a tile where nothing stands", () => {
		let labels = inspect(ENGLISH, viewWithHouse(), { x: 30, y: 20 }).map(([label]) => label);

		expect(labels).toContain(ENGLISH.t("inspector.road"));
		expect(labels).toContain(ENGLISH.t("inspector.trees"));
		expect(labels).not.toContain(ENGLISH.t("inspector.building"));
	});
});
