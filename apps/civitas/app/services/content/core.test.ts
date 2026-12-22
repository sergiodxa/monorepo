/**
 * The core pack's contract: it passes the schema every imported pack meets, and its ids never
 * change, since saves hold them. Removing or renaming a core id fails here first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { MONTH, YEAR } from "~/app/services/simulation/calendar";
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

	test("keeps the developed start solvent for ten years with full primary care", () => {
		let scenario = coreContent().scenarios[DEVELOPED_BUENOS_AIRES];
		if (scenario === undefined) throw new Error("The core content lacks the developed start");
		let founded = foundScenario({ seed: "core-test" }, scenario, { trackChanges: false });
		if (isFailure(founded)) throw founded.error;
		let sim = founded.data;
		let account = sim.world.data.governments[sim.world.data.player.government]?.account ?? "";
		for (let year = 0; year < 10; year++) {
			sim.advanceTo(sim.time + YEAR);
			let primary = sim.world.data.stats.healthcare.byKind?.primary;

			expect(sim.world.balance(account)).toBeGreaterThan(0);
			expect(primary?.treated).toBe(primary?.need);
		}
	}, 300_000);

	test("founds the developed Buenos Aires start housed, employed, schooled and cared for", () => {
		let scenario = coreContent().scenarios[DEVELOPED_BUENOS_AIRES];
		if (scenario === undefined) throw new Error("The core content lacks the developed start");
		let founded = foundScenario({ seed: "core-test" }, scenario, { trackChanges: false });
		if (isFailure(founded)) throw founded.error;
		let sim = founded.data;
		let { stats } = sim.world.data;

		expect(sim.time).toBe(24 * MONTH);
		expect(stats.population).toBeGreaterThan(0);
		expect(stats.population).toBeLessThanOrEqual(stats.housingCapacity);
		expect(stats.employed).toBeGreaterThan(0);
		expect(stats.education.students).toBeGreaterThan(0);
		expect(stats.education.enrolled).toBe(stats.education.students);
		expect(stats.healthcare.byKind?.primary.treated).toBe(stats.healthcare.byKind?.primary.need);
		expect(stats.healthcare.unmet).toEqual({ unreached: 0, full: 0 });
		let types = Object.values(sim.world.data.buildings).map((building) => building.type);
		expect(types).toEqual(expect.arrayContaining(["school", "clinic", "park"]));

		sim.advance(1);
		for (let report of sim.diagnostics().development) {
			expect(report.survey?.blocked["no-road"] ?? 0, report.zone).toBe(0);
			expect(report.survey?.blocked.site ?? 0, report.zone).toBe(0);
		}
	});
});
