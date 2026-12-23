/**
 * The city's taxes in the Laws window: the taxes the city levies with their rate and receipts,
 * and the bill a row's form proposes, kept to taxes it levies and rates the engine accepts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";

import { bandPayers, cityTaxes, propertyPhaseNote, readTaxCommand } from "./city-taxes";
import { localeFor } from "./language";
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
	test("lists each tax the city levies, the property tax as one general row over its bands", () => {
		let view = city();
		let taxes = cityTaxes(view);

		expect(taxes.map((tax) => tax.kind)).toEqual(["business", "property"]);
		expect(taxes[0]?.rate).toBe(0.05);
		let property = taxes[1]!;
		expect(property.rate).toBeCloseTo((0.03 + 0.05 + 0.07 + 0.09 + 0.12) / 5);
		expect(property.bands?.map((band) => [band.kind, band.rate])).toEqual([
			["property1", 0.03],
			["property2", 0.05],
			["property3", 0.07],
			["property4", 0.09],
			["property5", 0.12],
		]);
	});

	test("proposes the typed percent as a fraction, and nothing outside what the engine takes", () => {
		let view = city();

		expect(readTaxCommand(form("business", "3.5"), "set-tax", view)).toEqual({
			type: "set-tax-rate",
			actor: view.player,
			tax: "business",
			rate: 0.035,
		});
		expect(readTaxCommand(form("business", "60"), "set-tax", view)).toBeNull();
		expect(readTaxCommand(form("income", "5"), "set-tax", view)).toBeNull();
		expect(readTaxCommand(form("business", "5"), "counter", view)).toBeNull();
	});

	test("proposes the general property rate or a single band's", () => {
		let view = city();

		expect(readTaxCommand(form("property", "8"), "set-tax", view)).toMatchObject({
			tax: "property",
			rate: 0.08,
		});
		expect(readTaxCommand(form("property4", "10"), "set-tax", view)).toMatchObject({
			tax: "property4",
			rate: 0.1,
		});
	});

	test("names the classes that pay each band", () => {
		let locale = localeFor("es");

		expect(bandPayers(locale, "property1")).toBe("clase baja extrema y clase baja");
		expect(bandPayers(locale, "property2")).toBe("clase trabajadora y clase media baja");
		expect(bandPayers(locale, "property3")).toBe("clase media");
	});

	test("says why a small town's property tax collects nothing or part of its rate", () => {
		let locale = localeFor("es");

		expect(propertyPhaseNote(locale, 617)).toBe(
			"No cobra nada todavía: empieza con 1.000 vecinos y llega a la tasa completa con 3.000.",
		);
		expect(propertyPhaseNote(locale, 2_000)).toBe(
			"Cobra una parte de la tasa: llega a la completa con 3.000 vecinos.",
		);
		expect(propertyPhaseNote(locale, 3_000)).toBeNull();
	});
});
