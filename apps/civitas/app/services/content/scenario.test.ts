/**
 * The founding rules a scenario is held to, each broken once, and the core scenarios passing
 * them all; content loading refuses a scenario that breaks one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Scenario } from "~/app/services/simulation/scenario";

import { ARGENTINA } from "~/app/services/simulation/scenario";

import { corePack } from "./core";
import { loadContent } from "./load";
import { validateScenario } from "./scenario";
import { parsePack } from "./schema";

/** The error code and path `change` makes the Argentina scenario fail with. */
function refusal(change: (scenario: Scenario) => void) {
	let scenario = structuredClone(ARGENTINA);
	change(scenario);
	let checked = validateScenario("argentina", scenario);
	return isFailure(checked) ? [checked.error.code, checked.error.path] : null;
}

describe("validateScenario", () => {
	test("passes every core scenario", () => {
		for (let [id, scenario] of Object.entries(corePack().scenarios ?? {})) {
			expect(isSuccess(validateScenario(id, scenario))).toBe(true);
		}
	});

	test("refuses a scenario with no playable territory, player or funder", () => {
		expect(
			refusal((s) => {
				for (let territory of s.territories) delete territory.playable;
			}),
		).toEqual(["missing-playable", "scenarios.argentina.territories"]);
		expect(
			refusal((s) => {
				for (let government of s.governments) delete government.player;
			}),
		).toEqual(["missing-player", "scenarios.argentina.governments"]);
		expect(
			refusal((s) => {
				for (let government of s.governments) delete government.funder;
			}),
		).toEqual(["missing-funder", "scenarios.argentina.governments"]);
	});

	test("refuses a duplicate id and a reference to a territory or government it lacks", () => {
		expect(refusal((s) => s.territories.push({ ...s.territories[0]!, name: "again" }))?.[0]).toBe(
			"duplicate-id",
		);
		expect(
			refusal((s) => {
				s.territories[1]!.parent = "t-nowhere";
			}),
		).toEqual(["unknown-reference", "scenarios.argentina.territories.1.parent"]);
		expect(
			refusal((s) => {
				s.governments[0]!.jurisdiction = "t-nowhere";
			}),
		).toEqual(["unknown-reference", "scenarios.argentina.governments.0.jurisdiction"]);
	});

	test("content loading refuses a pack whose scenario cannot found a city", () => {
		let broken = structuredClone(ARGENTINA);
		for (let government of broken.governments) delete government.funder;
		let loaded = loadContent([
			corePack(),
			{
				id: "odd",
				version: "1.0.0",
				format: 1,
				name: "Odd",
				requires: [{ id: "core", version: "^1.0.0" }],
				scenarios: { "odd/nowhere": broken },
			},
		]);

		expect(isFailure(loaded) && loaded.error.code).toBe("missing-funder");
	});

	test("a pack's scenario may carry an opening, a population and balances", async () => {
		let pack = (opening: unknown[]) => ({
			id: "town",
			version: "1.0.0",
			format: 1,
			name: "Town",
			requires: [{ id: "core", version: "^1.0.0" }],
			scenarios: {
				"town/grid": {
					...structuredClone(ARGENTINA),
					opening,
					population: [10, 10, 10, 10, 10, 10, 10],
					balances: { "g-ar-caba": 100_000 },
				},
			},
		});

		let good = await parsePack(pack([{ type: "generate", generator: "grid-town", version: 1 }]));
		let bad = await parsePack(pack([{ type: "summon", what: "dragon" }]));

		expect(isSuccess(good)).toBe(true);
		expect(isFailure(bad) && bad.error.code).toBe("invalid-pack");
	});
});
