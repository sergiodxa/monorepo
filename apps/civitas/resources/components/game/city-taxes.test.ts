/**
 * The city's taxes in the Laws window: the taxes the city levies with their rate and receipts,
 * and the bill a row's form proposes, kept to taxes it levies and rates the engine accepts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";

import { cityTaxes, readTaxCommand } from "./city-taxes";
import { createView } from "./view";

/** A new city's view, whose government levies the business tax. */
function city() {
	return createView(Simulation.create({ seed: "city-taxes", width: 32, height: 32 }).snapshot());
}

/** A tax row's form data with `tax` and `rate` in percent. */
function form(tax: string, rate: string): FormData {
	let data = new FormData();
	data.set("tax", tax);
	data.set("rate", rate);
	return data;
}

describe("city taxes", () => {
	test("lists each tax the city levies with its current rate", () => {
		let view = city();
		let taxes = cityTaxes(view);

		expect(taxes.map((tax) => tax.kind)).toEqual(view.governments[view.player]!.levies);
		expect(taxes[0]?.rate).toBe(view.governments[view.player]!.taxRates[taxes[0]!.kind]);
	});

	test("proposes the typed percent as a fraction, and nothing outside what the engine takes", () => {
		let view = city();
		let kind = cityTaxes(view)[0]!.kind;

		expect(readTaxCommand(form(kind, "3.5"), "set-tax", view)).toEqual({
			type: "set-tax-rate",
			actor: view.player,
			tax: kind,
			rate: 0.035,
		});
		expect(readTaxCommand(form(kind, "60"), "set-tax", view)).toBeNull();
		expect(readTaxCommand(form("income", "5"), "set-tax", view)).toBeNull();
		expect(readTaxCommand(form(kind, "5"), "counter", view)).toBeNull();
	});
});
