/**
 * The offer to sewer the streets without one in a real browser: neighbourhoods costliest first
 * with the engine's length and price, the whole city last, and what shows before an outfall or
 * once every street is sewered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { SewerOffers } from "~/app/services/simulation/commands";

import { localeFor } from "./language";
import { SewerOffersPanel } from "./sewer-offers";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

const NAMES = { "nb-1": { name: "Villa Crespo" }, "nb-2": { name: "Palermo" } };

const OFFERS: SewerOffers = {
	neighbourhoods: {
		"nb-1": { length: 1_200, cost: 1_440_000, joined: true, waiting: 0 },
		"nb-2": { length: 3_400, cost: 4_080_000, joined: true, waiting: 0 },
	},
	city: { length: 5_100, cost: 6_120_000, joined: true, waiting: 0 },
	outfall: true,
};

test("lists the neighbourhoods costliest first, then the whole city, each with its quote", () => {
	result = render(<SewerOffersPanel locale={SPANISH} offers={OFFERS} names={NAMES} />);
	let rows = [...result.container.querySelectorAll("[data-sewer-offer]")];
	expect(rows.map((row) => row.getAttribute("data-sewer-offer"))).toEqual(["nb-2", "nb-1", ""]);
	expect(rows[0]?.textContent?.replace(/\s/g, " ")).toBe(
		"Palermo3,4 km de calle · $ 40.800Tender cloacas",
	);
	expect(rows[2]?.textContent?.replace(/\s/g, " ")).toBe(
		"Toda la ciudad5,1 km de calle · $ 61.200Tender cloacas",
	);
	expect(rows[2]?.querySelector<HTMLInputElement>('input[name="neighbourhood"]')?.value).toBe("");
});

test("says an outfall comes first, and says so once every street is sewered", () => {
	result = render(
		<div>
			<SewerOffersPanel locale={SPANISH} offers={{ ...OFFERS, outfall: false }} names={NAMES} />
			<SewerOffersPanel
				locale={SPANISH}
				offers={{
					neighbourhoods: {},
					city: { length: 0, cost: 0, joined: true, waiting: 0 },
					outfall: true,
				}}
				names={NAMES}
			/>
		</div>,
	);
	let [before, done] = result.container.querySelectorAll("[data-sewer-offers]");
	expect(before?.textContent).toBe(
		"Las cloacas necesitan dónde volcar: primero construí una descarga.",
	);
	expect(before?.querySelector("form")).toBeNull();
	expect(done?.textContent).toBe("Todas las calles de la ciudad tienen cloacas.");
});
