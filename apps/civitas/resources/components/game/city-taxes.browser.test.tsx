/**
 * The city's taxes in a real browser: the property tax reads as one general rate with a note on
 * why a small town collects none of it, and its five bands, each naming the classes that pay it,
 * wait in a closed detail beneath.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";

import { CityTaxes } from "./city-taxes";
import { localeFor } from "./language";
import { createView } from "./view";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

test("shows the general property rate, why a new town collects none, and its bands in a detail", () => {
	let view = createView(
		Simulation.create({ seed: "city-taxes", width: 32, height: 32 }).snapshot(),
	);
	result = render(<CityTaxes view={view} locale={localeFor("es")} />);
	let panel = result.container;

	let rows = [...panel.querySelectorAll<HTMLFormElement>("[data-city-tax]")];
	expect(rows.map((row) => row.dataset.cityTax)).toEqual([
		"business",
		"property",
		"property1",
		"property2",
		"property3",
		"property4",
		"property5",
	]);
	let general = panel.querySelector<HTMLFormElement>("[data-city-tax=property]")!;
	expect(general.querySelector<HTMLInputElement>("input[name=rate]")!.value).toBe("7.2");
	expect(general.querySelector("[data-tax-note]")!.textContent).toContain("No cobra nada todavía");

	let bands = panel.querySelector<HTMLDetailsElement>("details[data-property-bands]")!;
	expect(bands.open).toBe(false);
	expect(bands.querySelector("[data-city-tax=property1] [data-tax-note]")!.textContent).toBe(
		"La pagan: clase baja extrema y clase baja",
	);
});
