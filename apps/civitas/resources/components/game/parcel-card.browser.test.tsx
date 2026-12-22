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

/** The card's text for a treasury holding `balance` centavos. */
function card(balance: number): HTMLElement {
	result = render(
		<ParcelCard
			parcel={PARCEL}
			seller="Gobierno de la Provincia de Buenos Aires"
			balance={balance}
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

test("buys with a button when the treasury can pay, and says what is missing when it cannot", () => {
	let button = card(1_000_000_000).querySelector<HTMLButtonElement>("[data-parcel-action] button");
	expect(button?.type).toBe("submit");
	expect(button?.textContent).toMatch(/^Comprar por \$\s?7\.552\.800$/);
	result!.cleanup();
	expect(card(500_000_000).querySelector("[data-parcel-action]")!.textContent).toMatch(
		/^A la tesorería le faltan \$\s?2\.552\.800 para este terreno$/,
	);
});
