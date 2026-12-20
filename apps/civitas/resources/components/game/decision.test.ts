/**
 * Decision sentences: a budget tax change and tariff relief read in English and Spanish with the
 * engine's measurement, and the view keeps decisions in the order they arrive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Decision } from "~/app/services/simulation/governance";

import { Simulation } from "~/app/services/simulation/engine";
import { governSimulated } from "~/app/services/simulation/governance";
import { toCentavos } from "~/app/services/simulation/money";

import { decisionText } from "./decision";
import { localeFor } from "./language";
import { applyChanges, createView } from "./view";

/** The names a decision reads its government's name from. */
const NAMES = { governments: { "g-p": { name: "The province" } }, accounts: {} } as never;

/** A provincial business tax rise after three deficit months. */
const RAISE: Decision = {
	at: 0,
	government: "g-p",
	rule: "balance-budget",
	action: { kind: "tax-rate", tax: "business", from: 0.04, to: 0.045 },
	measured: -3,
	threshold: -3,
};

test("words a tax rise with the deficit run that caused it", () => {
	expect(decisionText(localeFor("en"), NAMES, RAISE)).toBe(
		"The province raised business tax from 4% to 4.5% after 3 months of deficit.",
	);
	expect(decisionText(localeFor("es"), NAMES, RAISE)).toBe(
		"The province subió ingresos brutos de 4% a 4,5% tras 3 meses de déficit.",
	);
});

test("words tariff relief with the share of wages bills took", () => {
	let relief: Decision = {
		...RAISE,
		rule: "tariff-relief",
		action: { kind: "enact-policy", policy: "tariff-relief" },
		measured: 0.14,
		threshold: 0.1,
	};

	expect(decisionText(localeFor("en"), NAMES, relief)).toContain(
		"utility bills took 14% of household wages (limit 10%)",
	);
});

test("keeps decisions in arrival order", () => {
	let view = createView(
		Simulation.create({ seed: "decision-test", width: 48, height: 32 }).snapshot(),
	);

	applyChanges(view, [
		{ type: "decision", decision: RAISE },
		{ type: "decision", decision: { ...RAISE, at: 60 } },
	]);

	expect(view.decisions.map((decision) => decision.at)).toEqual([0, 60]);
});

test("words a decision the engine takes when bills eat wages", () => {
	let sim = Simulation.create({ seed: "decision-test", width: 48, height: 32 });
	let view = createView(sim.snapshot());
	sim.takeChanges();
	sim.world.data.ledger.previous = {
		[sim.world.data.city.households]: { wages: toCentavos(1000), electricity: -toCentavos(500) },
	};
	governSimulated(sim.world);
	applyChanges(view, sim.takeChanges());
	let decision = view.decisions.at(-1);

	expect(decision).toBeDefined();
	if (decision === undefined) return;
	expect(decisionText(localeFor("es"), namesOf(view), decision)).toContain(
		"las tarifas se llevaban 50% del salario de los hogares (límite 10%)",
	);
});

/** The names the page reads from its view. */
function namesOf(view: ReturnType<typeof createView>) {
	return { governments: view.governments, accounts: view.accounts };
}
