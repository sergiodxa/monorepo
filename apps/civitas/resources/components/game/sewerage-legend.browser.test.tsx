/**
 * The sanitation view's legend in a real browser: each fate's count beside its map colour, a
 * waiting line before the engine answers, and the sewer offers folded under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { Sewerage } from "~/app/services/simulation/sewerage";

import { localeFor } from "./language";
import { SewerageLegend } from "./sewerage-legend";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

const SEWERAGE: Sewerage = {
	day: 40,
	buildings: {
		a: { sewered: true, wastewater: 1, service: 1, cause: null },
		b: { sewered: true, wastewater: 1, service: 0, cause: "treatment-full" },
		c: { sewered: false, wastewater: 1, service: 1, cause: null },
		d: { sewered: false, wastewater: 1, service: 0.5, cause: "septic-overflow" },
		e: { sewered: false, wastewater: 1, service: 0.2, cause: "septic-overflow" },
	},
	networks: [],
	onSite: { buildings: 3, wastewater: 3, absorbed: 1.7, overflow: 1.3 },
};

test("counts each fate beside its colour and folds the offers under it", () => {
	result = render(
		<SewerageLegend
			locale={SPANISH}
			sewerage={SEWERAGE}
			offers={{
				neighbourhoods: {
					"nb-1": { length: 800, cost: 960_000, joined: true, waiting: 0 },
					"nb-2": { length: 0, cost: 0, joined: true, waiting: 0 },
				},
				city: { length: 800, cost: 960_000, joined: true, waiting: 0 },
				outfall: true,
			}}
			names={{ "nb-1": { name: "Villa Crespo" } }}
		/>,
	);
	let legend = result.container.querySelector("[data-sewerage-legend]")!;
	let fates = [...legend.querySelectorAll("[data-fate]")].map((fate) => fate.textContent);
	expect(fates).toEqual([
		"1 edificio tratado",
		"1 con cloaca, sin tratar",
		"1 con pozo ciego",
		"2 pozos ciegos desbordados",
	]);
	let swatch = legend.querySelector<HTMLElement>('[data-fate="overflowing"] [aria-hidden]')!;
	expect(getComputedStyle(swatch).backgroundColor).toBe("rgb(179, 38, 30)");
	let offers = legend.querySelector("details")!;
	expect(offers.open).toBe(false);
	expect(offers.querySelector("summary")!.textContent).toBe("Tender cloacas · 1 barrio");
	expect(offers.querySelector('[data-sewer-offer="nb-1"]')).not.toBeNull();
});

test("says the sewerage is on its way, with no offers, before the engine answers", () => {
	result = render(<SewerageLegend locale={SPANISH} sewerage={null} offers={null} names={{}} />);
	let legend = result.container.querySelector("[data-sewerage-legend]")!;
	expect(legend.textContent).toBe("CloacasCalculando adónde va lo de cada edificio…");
	expect(legend.querySelector("details")).toBeNull();
});

test("puts the outfall first, with a button to place it, in place of offers the engine would refuse", () => {
	result = render(
		<SewerageLegend
			locale={SPANISH}
			sewerage={SEWERAGE}
			offers={{
				neighbourhoods: { "nb-1": { length: 800, cost: 960_000, joined: true, waiting: 0 } },
				city: { length: 800, cost: 960_000, joined: true, waiting: 0 },
				outfall: false,
			}}
			names={{ "nb-1": { name: "Villa Crespo" } }}
		/>,
	);
	let legend = result.container.querySelector("[data-sewerage-legend]")!;
	expect(legend.querySelector("details")).toBeNull();
	expect(legend.querySelector("[data-needs-outfall]")!.textContent).toBe(
		"Primero hace falta una descarga cloacal junto al agua.Ubicar la descarga",
	);
});

test("lists the river's grades by colour once the engine reports the river, and none before", () => {
	result = render(
		<SewerageLegend locale={SPANISH} sewerage={null} offers={null} names={{}} river />,
	);

	let grades = [...result.container.querySelectorAll("[data-river-legend] [data-grade]")];
	expect(grades.map((grade) => grade.textContent)).toEqual([
		"limpio",
		"aceptable",
		"malo",
		"muy sucio",
	]);

	result.cleanup();
	result = render(<SewerageLegend locale={SPANISH} sewerage={null} offers={null} names={{}} />);
	expect(result.container.querySelector("[data-river-legend]")).toBeNull();
});

test("offers a lift station for homes below the outfall, and counts them under each sewer offer", () => {
	result = render(
		<SewerageLegend
			locale={SPANISH}
			sewerage={SEWERAGE}
			offers={{
				neighbourhoods: {
					"nb-1": { length: 800, cost: 960_000, joined: true, waiting: 0, below: 12 },
				},
				city: { length: 800, cost: 960_000, joined: true, waiting: 0, below: 12 },
				lifts: {
					"nb-1": { homes: 12, people: 40, site: { x: 4, y: 9 }, cost: 20_000_000 },
					"": { homes: 3, people: 9, site: null, cost: 20_000_000 },
				},
				outfall: true,
			}}
			names={{ "nb-1": { name: "Villa Crespo" } }}
		/>,
	);
	let lifts = result.container.querySelector<HTMLDetailsElement>("[data-lifts]")!;
	expect(lifts.open).toBe(true);
	expect(lifts.querySelector("summary")!.textContent).toBe("Bombeo cloacal · 2 barrios");
	let first = lifts.querySelector<HTMLFormElement>('form[data-lift="nb-1"]')!;
	expect(first.textContent).toContain("Villa Crespo");
	expect(first.textContent).toContain("12 casas sin desagüe · 40 vecinos");
	expect(new FormData(first).get("x")).toBe("4");
	expect(first.querySelector("button")!.disabled).toBe(false);
	let unnamed = lifts.querySelector<HTMLFormElement>('form[data-lift=""]')!;
	expect(unnamed.textContent).toContain("Sin barrio");
	expect(unnamed.querySelector("button")!.disabled).toBe(true);
	expect(unnamed.querySelector("[data-lift-nosite]")).not.toBeNull();
	expect(
		result.container.querySelector('[data-sewer-offer="nb-1"] [data-sewer-below]')!.textContent,
	).toBe("12 casas quedan más bajas que la descarga");
});

test("compares the treatment works, cheapest over ten years first, each placing at its site", () => {
	/** A works option at `distance` metres, with its price and ten-year total in centavos. */
	function option(building: string, distance: number, cost: number, tenYears: number) {
		return {
			building,
			site: { x: distance / 100, y: 3 },
			distance,
			capacity: 1500,
			construction: cost - 100,
			land: 60,
			main: 40,
			cost,
			monthly: 1_000_00,
			tenYears,
		};
	}
	result = render(
		<SewerageLegend
			locale={SPANISH}
			sewerage={SEWERAGE}
			offers={{
				neighbourhoods: {},
				city: { length: 0, cost: 0, joined: true, waiting: 0 },
				works: [
					option("treatmentPlant", 1997, 90_000_000, 210_000_000),
					option("sewageLagoons", 2000, 40_000_000, 160_000_000),
				],
				outfall: true,
			}}
			names={{}}
		/>,
	);
	let works = result.container.querySelector<HTMLDetailsElement>("[data-works]")!;
	expect(works.querySelector("summary")!.textContent).toBe("Tratamiento · 2 opciones");
	let rows = [...works.querySelectorAll<HTMLFormElement>("form[data-works]")];
	expect(rows.map((row) => row.dataset.works)).toEqual(["sewageLagoons", "treatmentPlant"]);
	expect(rows[0]!.querySelector("[data-works-cheapest]")).not.toBeNull();
	expect(rows[1]!.querySelector("[data-works-cheapest]")).toBeNull();
	expect(rows[0]!.textContent).toContain("A 2 km de la descarga");
	expect(rows[1]!.textContent).toContain("A 2 km de la descarga");
	let form = new FormData(rows[0]!);
	expect([form.get("building"), form.get("x"), form.get("y"), form.get("connect")]).toEqual([
		"sewageLagoons",
		"20",
		"3",
		"true",
	]);
});
