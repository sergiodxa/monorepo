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
import { SanitationStart, SewerOffersPanel, namedOffers } from "./sewer-offers";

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

test("puts the outfall first with offers disabled, and says so once every street is sewered", () => {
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
	let first = before?.querySelector<HTMLFormElement>('[data-action="place-outfall"]');
	expect(first?.textContent).toBe(
		"Primero hace falta una descarga cloacal junto al agua.Ubicar la descarga",
	);
	let lays = [...(before?.querySelectorAll<HTMLButtonElement>("[data-sewer-offer] button") ?? [])];
	expect(lays).toHaveLength(3);
	expect(lays.every((button) => button.disabled)).toBe(true);
	expect(done?.textContent).toBe("Todas las calles de la ciudad tienen cloacas.");
});

test("disables an offer no road joins to the sewers, and counts the lots waiting for one", () => {
	let offers: SewerOffers = {
		...OFFERS,
		neighbourhoods: {
			"nb-1": { length: 1200, cost: 1_440_000, joined: false, waiting: 0 },
			"nb-2": { length: 3400, cost: 4_080_000, joined: true, waiting: 7 },
		},
	};
	result = render(<SewerOffersPanel locale={SPANISH} offers={offers} names={NAMES} />);
	let crespo = result.container.querySelector('[data-sewer-offer="nb-1"]')!;
	expect(crespo.querySelector("button")!.disabled).toBe(true);
	expect(crespo.querySelector("[data-sewer-unjoined]")!.textContent).toBe(
		"Ningún camino une estas calles con la cloaca de la descarga. Construí uno, o poné la descarga con su conexión.",
	);
	let palermo = result.container.querySelector('[data-sewer-offer="nb-2"]')!;
	expect(palermo.querySelector("button")!.disabled).toBe(false);
	expect(palermo.querySelector("[data-sewer-waiting]")!.textContent).toBe("7 lotes esperan cloaca");
	expect(crespo.querySelector("[data-sewer-waiting]")).toBeNull();
});

test("sizes the offers to their content rather than the panel around them", () => {
	result = render(
		<div style={{ inlineSize: "40rem" }}>
			<SewerOffersPanel locale={SPANISH} offers={OFFERS} names={NAMES} />
		</div>,
	);
	let panel = result.container.querySelector<HTMLElement>("[data-sewer-offers]")!;
	expect(panel.getBoundingClientRect().width).toBeLessThan(400);
});

test("leaves out a neighbourhood with no street left to sewer", () => {
	let offers: SewerOffers = {
		...OFFERS,
		neighbourhoods: {
			...OFFERS.neighbourhoods,
			"nb-3": { length: 0, cost: 0, joined: true, waiting: 0 },
		},
	};
	expect(namedOffers(offers, NAMES).map((offer) => offer.neighbourhood)).not.toContain("nb-3");
});

test("offers an older game the start of sanitation, saying the city has a year before it costs", () => {
	result = render(<SanitationStart locale={localeFor("es")} />);

	let form = result.container.querySelector<HTMLFormElement>("form[data-sanitation-start]")!;
	expect(form.textContent).toContain("un año");
	expect(form.querySelector<HTMLButtonElement>("button[type=submit]")!.textContent).toBe(
		"Empezar a ocuparse de las cloacas",
	);
});
