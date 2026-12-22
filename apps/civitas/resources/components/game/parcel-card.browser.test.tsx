/**
 * The card beside the parcel under the pointer: price, seller and size, what it touches and
 * what stands on it, and whether the treasury can pay, in a real browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { ParcelOffer } from "~/app/services/simulation/land-sales";

import { localeFor } from "./language";
import { ParcelCard } from "./parcel-card";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** A 41-hectare parcel on the highway with a road already across it, for $ 7,552,800. */
const PARCEL: ParcelOffer = {
	id: "parcel-640-0",
	territory: "t-ar-ba",
	seller: "g-ar-ba",
	sellerKind: "province",
	tiles: [0],
	bounds: { x: 640, y: 0, width: 64, height: 64 },
	area: 409_600,
	price: 755_280_000,
	features: { water: false, highwayFrontage: true },
	standing: { roads: 3, buildings: 0 },
};

/** The card for a treasury holding `balance` centavos that had `surplus` left last month. */
function card(balance: number, surplus: number | null = null): HTMLElement {
	result = render(
		<ParcelCard
			parcel={PARCEL}
			seller="Gobierno de la Provincia de Buenos Aires"
			balance={balance}
			surplus={surplus}
			locale={localeFor("es")}
			at={{ left: 10, top: 10 }}
		/>,
	);
	return result.container.querySelector<HTMLElement>("[data-parcel-card]")!;
}

test("names the seller, the price, the size and what it touches", () => {
	let text = card(1_000_000_000).textContent ?? "";
	expect(text).toContain("Vende: Gobierno de la Provincia de Buenos Aires");
	expect(text).toContain("7.552.800");
	expect(text).toContain("41 ha");
	expect(text).toContain("Sobre la autopista");
	expect(text).toContain("Ya hay 3 tramos de calle, que siguen siendo de sus dueños");
});

test("buys in cash by default, offering instalments with each month's payment", () => {
	let action = card(1_000_000_000).querySelector<HTMLElement>("[data-parcel-action]")!;
	let plans = [...action.querySelectorAll<HTMLLabelElement>("[data-plan]")];

	expect(plans.map((plan) => plan.textContent)).toEqual([
		expect.stringMatching(/^Al contado: \$\s?7\.552\.800$/),
		expect.stringMatching(/^12 cuotas de \$\s?629\.400$/),
		expect.stringMatching(/^60 cuotas de \$\s?125\.880$/),
		expect.stringMatching(/^120 cuotas de \$\s?62\.940$/),
	]);
	expect(action.querySelector<HTMLInputElement>("input:checked")?.value).toBe("1");
	expect(action.textContent).toContain("Sin interés: en cuotas se paga el mismo total");
	expect(action.querySelector<HTMLButtonElement>("button")?.type).toBe("submit");
});

test("marks an instalment above last month's surplus, and leaves out a payment the treasury lacks", () => {
	let action = card(50_000_000, 10_000_000).querySelector<HTMLElement>("[data-parcel-action]")!;

	expect(action.querySelector<HTMLInputElement>('input[value="1"]')?.disabled).toBe(true);
	expect(action.querySelector<HTMLInputElement>("input:checked")?.value).toBe("60");
	expect(action.querySelector("[data-plan='60']")?.hasAttribute("data-over")).toBe(true);
	expect(getComputedStyle(action.querySelector("[data-plan='60']")!).color).toBe(
		"rgb(179, 38, 30)",
	);
	expect(action.querySelector("[data-over-surplus]")).not.toBeNull();
});

test("says what is missing when the treasury cannot pay even the smallest instalment", () => {
	expect(card(5_000_000).querySelector("[data-parcel-action]")!.textContent).toMatch(
		/^A la tesorería le faltan \$\s?12\.940 para este terreno$/,
	);
});
