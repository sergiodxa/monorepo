/**
 * The policies panel's catalog grouping and the commands its form makes, enacted against a real
 * simulation so the engine's own checks accept them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";
import { POLICIES } from "~/app/services/simulation/policies";

import { localeFor } from "./language";
import {
	inForceLine,
	mechanismName,
	mechanisms,
	parameterLabel,
	parameterUnit,
	policyDescription,
	policyName,
	readPolicyCommand,
} from "./policy";

/** A form holding the given fields. */
function form(fields: Record<string, string>): FormData {
	let data = new FormData();
	for (let [name, value] of Object.entries(fields)) data.set(name, value);
	return data;
}

describe("mechanisms", () => {
	test("offers opposing policies together and names every one in both languages", () => {
		let tariffs = mechanisms().find((mechanism) => mechanism.key === "utility-tariffs");

		expect(tariffs?.policies.map((policy) => policy.id)).toEqual([
			"utility-tariffs/flat",
			"utility-tariffs/cross-subsidy",
		]);
		for (let locale of [localeFor("en"), localeFor("es")]) {
			for (let policy of Object.values(POLICIES)) {
				expect(policyName(locale, policy.id), policy.id).not.toBe(policy.id);
				expect(policyDescription(locale, policy.id), policy.id).not.toBe("");
				expect(mechanismName(locale, policy.key), policy.key).not.toBe(policy.key);
				for (let [name, parameter] of Object.entries(policy.parameters)) {
					expect(parameterLabel(locale, name), name).not.toBe(name);
					expect(parameterUnit(locale, parameter), parameter.unit).not.toBe(parameter.unit);
				}
			}
		}
	});
});

describe("readPolicyCommand", () => {
	test("enacts the chosen policy, reading shares in percent", () => {
		let command = readPolicyCommand(
			form({
				mechanism: "utility-tariffs",
				policy: "utility-tariffs/cross-subsidy",
				"utility-tariffs/cross-subsidy:householdShare": "40",
				"utility-tariffs/cross-subsidy:electricityTariff": "0.2",
				"utility-tariffs/flat:waterTariff": "9",
			}),
			"enact",
			"g-1",
		);

		expect(command).toEqual({
			type: "enact-policy",
			actor: "g-1",
			policy: "utility-tariffs/cross-subsidy",
			parameters: { householdShare: 0.4, electricityTariff: 0.2 },
		});
	});

	test("repeals the mechanism when the repeal button sent the form", () => {
		let command = readPolicyCommand(form({ mechanism: "utility-tariffs" }), "repeal", "g-1");

		expect(command).toEqual({ type: "repeal-policy", actor: "g-1", key: "utility-tariffs" });
	});

	test("makes a command the engine accepts and records", () => {
		let simulation = Simulation.create({ seed: "policy-test", width: 48, height: 32 });
		let actor = simulation.player;
		let command = readPolicyCommand(
			form({ mechanism: "utility-tariffs", policy: "utility-tariffs/flat" }),
			"enact",
			actor,
		);
		if (command === null) throw new Error("no command");

		let result = simulation.execute(command);
		let enacted = simulation.snapshot().governments[actor]?.policies["utility-tariffs"];

		expect(result.status).toBe("success");
		expect(inForceLine(localeFor("en"), enacted)).toBe("In force: Flat tariff");
		expect(inForceLine(localeFor("es"), enacted)).toBe("Vigente: Tarifa plana");
	});
});
