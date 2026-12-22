/**
 * The core pack's contract: it passes the schema every imported pack meets, and its ids never
 * change, since saves hold them. Removing or renaming a core id fails here first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { MONTH } from "~/app/services/simulation/calendar";
import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { foundScenario } from "~/app/services/simulation/founding";

import { coreContent, corePack, DEVELOPED_BUENOS_AIRES } from "./core";
import { parsePack } from "./schema";

/** Every core building id a save may hold; ids are only ever added to this list. */
const CORE_BUILDING_IDS = [
	"house",
	"apartments",
	"shop",
	"offices",
	"mixedUse",
	"workshop",
	"factory",
	"school",
	"clinic",
	"generator",
	"solar",
	"waterPump",
	"park",
	"port",
];

describe("the core pack", () => {
	test("passes the schema every pack meets, after a trip through JSON", async () => {
		let parsed = await parsePack(JSON.parse(JSON.stringify(corePack())));

		expect(isSuccess(parsed)).toBe(true);
	});

	test("keeps every id a save may hold", () => {
		let ids = Object.keys(corePack().buildings ?? {});

		expect(ids).toEqual(expect.arrayContaining(CORE_BUILDING_IDS));
		expect(Object.keys(corePack().scenarios ?? {})).toContain("argentina");
	});

	test("holds the catalog's building types unchanged", () => {
		for (let [id, type] of Object.entries(BUILDING_TYPES)) {
			expect(corePack().buildings?.[id]).toEqual({
				...type,
				...(type.zones && { zones: [...type.zones] }),
			});
		}
	});

	test("loads alone, and every world shares the one frozen set", () => {
		expect(coreContent()).toBe(coreContent());
		expect(coreContent().buildings).toEqual(BUILDING_TYPES);
	});

	test("founds the developed Buenos Aires start housed, employed and the same every time", () => {
		let scenario = coreContent().scenarios[DEVELOPED_BUENOS_AIRES];
		if (scenario === undefined) throw new Error("The core content lacks the developed start");
		let found = () => {
			let founded = foundScenario({ seed: "core-test" }, scenario, { trackChanges: false });
			if (isFailure(founded)) throw founded.error;
			return founded.data;
		};
		let sim = found();
		let { stats } = sim.world.data;

		expect(sim.time).toBe(24 * MONTH);
		expect(stats.population).toBeGreaterThan(0);
		expect(stats.population).toBeLessThanOrEqual(stats.housingCapacity);
		expect(stats.employed).toBeGreaterThan(0);
		expect(found().snapshot()).toEqual(sim.snapshot());
	});
});
