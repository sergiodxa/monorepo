/**
 * Policies as data: the catalog's entries hold together, parameters are filled and range-checked,
 * the policy in force follows the innermost government that enacted one, and the policy
 * commands enact, amend and repeal through the same checks as every command.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { PolicyDefinition } from "./policies";

import { Simulation } from "./engine";
import { POLICIES, policyFor, resolveParameters, utilityTariff } from "./policies";
import { ARGENTINA } from "./scenario";
import { DEFAULT_CONFIG, World } from "./world";

/** A Buenos Aires world with no city built, for policy bookkeeping only. */
function create() {
	return Simulation.create({ seed: "policies" }, { trackChanges: false });
}

const CITY = "g-ar-caba";
const NATION = "g-ar";

describe("catalog", () => {
	test("each entry's id is its key, prefixed by its mechanism", () => {
		for (let [id, definition] of Object.entries(POLICIES)) {
			expect(definition.id).toBe(id);
			expect(id.startsWith(`${definition.key}/`)).toBe(true);
		}
	});

	test("every default lies in its range", () => {
		for (let definition of Object.values(POLICIES)) {
			for (let range of Object.values(definition.parameters)) {
				expect(range.min).toBeLessThanOrEqual(range.default);
				expect(range.default).toBeLessThanOrEqual(range.max);
			}
		}
	});

	test("every mechanism with a policy offers an opposing one to compare it against", () => {
		let byKey = new Map<string, number>();
		for (let definition of Object.values(POLICIES)) {
			byKey.set(definition.key, (byKey.get(definition.key) ?? 0) + 1);
		}
		for (let count of byKey.values()) expect(count).toBeGreaterThanOrEqual(2);
	});

	test("tariff defaults match the scenario's prices, so enacting one changes nothing at first", () => {
		let flat = POLICIES["utility-tariffs/flat"];
		expect(flat?.parameters.electricityTariff?.default).toBe(
			DEFAULT_CONFIG.prices.electricityTariff,
		);
		expect(flat?.parameters.waterTariff?.default).toBe(DEFAULT_CONFIG.prices.waterTariff);
	});
});

describe("resolveParameters", () => {
	let definition: PolicyDefinition = {
		id: "test/a",
		key: "utility-tariffs",
		power: "infrastructure",
		enactment: "decree",
		parameters: { rate: { unit: "share", default: 0.5, min: 0, max: 1, readBy: "economy" } },
	};

	test("fills what is left out from the defaults", () => {
		expect(resolveParameters(definition)).toEqual({ parameters: { rate: 0.5 } });
		expect(resolveParameters(definition, { rate: 0.2 })).toEqual({ parameters: { rate: 0.2 } });
	});

	test("refuses an unknown parameter, a value out of range and one that is no number", () => {
		expect(resolveParameters(definition, { speed: 1 })).toEqual({
			parameter: "speed",
			problem: "unknown-parameter",
		});
		expect(resolveParameters(definition, { rate: 2 })).toEqual({
			parameter: "rate",
			problem: "out-of-range",
		});
		expect(resolveParameters(definition, { rate: Number.NaN })).toEqual({
			parameter: "rate",
			problem: "out-of-range",
		});
	});
});

describe("policy commands", () => {
	test("enacting puts the policy in force with filled parameters and the time", () => {
		let sim = create();
		sim.advance(5);
		let result = sim.execute({
			type: "enact-policy",
			actor: CITY,
			policy: "utility-tariffs/cross-subsidy",
			parameters: { householdShare: 0.25 },
		});
		expect(isSuccess(result)).toBe(true);
		expect(sim.world.data.governments[CITY]?.policies["utility-tariffs"]).toEqual({
			policy: "utility-tariffs/cross-subsidy",
			parameters: {
				electricityTariff: 0.18,
				waterTariff: 1.4,
				householdShare: 0.25,
				businessMultiplier: 1.5,
			},
			enactedAt: sim.time,
		});
	});

	test("enacting again replaces the mechanism's policy", () => {
		let sim = create();
		sim.execute({ type: "enact-policy", actor: CITY, policy: "utility-tariffs/cross-subsidy" });
		sim.execute({
			type: "enact-policy",
			actor: CITY,
			policy: "utility-tariffs/flat",
			parameters: { electricityTariff: 0.3 },
		});
		expect(sim.world.data.governments[CITY]?.policies["utility-tariffs"]?.policy).toBe(
			"utility-tariffs/flat",
		);
	});

	test("refuses an unknown policy, a missing power and a bad parameter, each with its code", () => {
		let sim = create();
		let codes = [
			{ type: "enact-policy", actor: CITY, policy: "utility-tariffs/free" },
			{ type: "enact-policy", actor: "g-ar-amba-rail", policy: "utility-tariffs/flat" },
			{
				type: "enact-policy",
				actor: CITY,
				policy: "utility-tariffs/flat",
				parameters: { electricityTariff: -1 },
			},
			{ type: "repeal-policy", actor: CITY, key: "utility-tariffs" },
		] as const;
		expect(
			codes.map((command) => {
				let result = sim.execute(command);
				return isFailure(result) ? result.error.code : "accepted";
			}),
		).toEqual(["unknown-policy", "unauthorized", "invalid-parameter", "no-policy"]);
	});

	test("repealing takes the policy out of force", () => {
		let sim = create();
		sim.execute({ type: "enact-policy", actor: CITY, policy: "utility-tariffs/flat" });
		expect(
			isSuccess(sim.execute({ type: "repeal-policy", actor: CITY, key: "utility-tariffs" })),
		).toBe(true);
		expect(sim.world.data.governments[CITY]?.policies["utility-tariffs"]).toBeUndefined();
	});

	test("an enacted policy reaches the page as a government change", () => {
		let sim = Simulation.create({ seed: "policies" });
		sim.takeChanges();
		sim.execute({ type: "enact-policy", actor: CITY, policy: "utility-tariffs/flat" });
		let change = sim.takeChanges().find((entry) => entry.type === "government");
		expect(change).toMatchObject({
			government: { id: CITY, policies: { "utility-tariffs": { policy: "utility-tariffs/flat" } } },
		});
	});
});

describe("street utilities", () => {
	test("the city switches streets to bare roads and back, holding the transportation power", () => {
		let sim = create();
		let territory = sim.world.municipality;
		sim.execute({ type: "enact-policy", actor: CITY, policy: "street-utilities/by-hand" });
		expect(policyFor(sim.world.data, territory, "street-utilities")?.policy).toBe(
			"street-utilities/by-hand",
		);
		sim.execute({ type: "repeal-policy", actor: CITY, key: "street-utilities" });
		expect(policyFor(sim.world.data, territory, "street-utilities")).toBeNull();
	});
});

describe("founding policies", () => {
	test("a new Buenos Aires game starts with its scenario's policies, held by the city", () => {
		let world = World.create(DEFAULT_CONFIG, ARGENTINA);

		for (let id of ARGENTINA.policies ?? []) {
			let definition = POLICIES[id];
			expect(definition, id).toBeDefined();
			if (definition === undefined) continue;
			let enacted = policyFor(world.data, "t-ar-caba", definition.key);
			expect(enacted?.policy).toBe(id);
			expect(enacted?.government).toBe("g-ar-caba");
			expect(enacted?.enactedAt).toBe(0);
		}
	});

	test("a scenario naming no policies founds a world with none in force", () => {
		let world = World.create(DEFAULT_CONFIG, { ...ARGENTINA, policies: [] });

		for (let government of Object.values(world.data.governments)) {
			expect(government.policies).toEqual({});
		}
	});
});

describe("policyFor", () => {
	test("is null until a government over the territory enacts one", () => {
		let sim = create();
		expect(policyFor(sim.world.data, sim.world.municipality, "utility-tariffs")).toBeNull();
	});

	test("an outer government's policy applies where no inner one has enacted", () => {
		let sim = create();
		sim.world.data.governments[NATION]?.powers.push("infrastructure");
		sim.execute({ type: "enact-policy", actor: NATION, policy: "utility-tariffs/flat" });
		expect(policyFor(sim.world.data, sim.world.municipality, "utility-tariffs")?.government).toBe(
			NATION,
		);

		sim.execute({ type: "enact-policy", actor: CITY, policy: "utility-tariffs/cross-subsidy" });
		expect(policyFor(sim.world.data, sim.world.municipality, "utility-tariffs")).toMatchObject({
			government: CITY,
			policy: "utility-tariffs/cross-subsidy",
		});
	});
});

describe("utilityTariff", () => {
	test("is the scenario's tariff when no policy applies", () => {
		let { data } = create().world;
		expect(utilityTariff(data, "t-ar-caba", data.city.households, "electricity")).toBe(
			data.config.prices.electricityTariff,
		);
	});

	test("charges households a share and businesses a multiple under a cross-subsidy", () => {
		let sim = create();
		sim.execute({
			type: "enact-policy",
			actor: CITY,
			policy: "utility-tariffs/cross-subsidy",
			parameters: { waterTariff: 2, householdShare: 0.25, businessMultiplier: 2 },
		});
		let { data } = sim.world;
		let territory = sim.world.municipality;
		expect(utilityTariff(data, territory, data.city.households, "water")).toBe(0.5);
		expect(utilityTariff(data, territory, data.city.businesses, "water")).toBe(4);
		expect(utilityTariff(data, territory, `a-${NATION}`, "water")).toBe(2);
	});
});
