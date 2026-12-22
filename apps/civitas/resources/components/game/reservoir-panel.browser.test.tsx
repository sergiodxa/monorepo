/**
 * The panel a marked-out reservoir shows before it is built: its size, storage and drought
 * release, its price and what it drowns, and a build button that names flooding homes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { ReservoirSummary } from "~/app/services/simulation/reservoirs";

import { localeFor } from "./language";
import { drownedLine, ReservoirPanel } from "./reservoir-panel";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

/** A 25-hectare reservoir drowning `lost`. */
function survey(lost: Partial<ReservoirSummary["lost"]> = {}): ReservoirSummary {
	return {
		hectares: 25,
		storage: 1_250_000,
		release: 8_000,
		lost: { buildings: [], homes: 0, residents: 0, roadTiles: 0, lineTiles: 0, ...lost },
	};
}

/** The rendered panel for `summary`. */
function panel(summary: ReservoirSummary, floodsHomes: boolean): HTMLElement {
	result = render(
		<ReservoirPanel
			summary={summary}
			cost={12_000_000}
			floodsHomes={floodsHomes}
			locale={SPANISH}
		/>,
	);
	return result.container.querySelector<HTMLElement>("[data-reservoir-panel]")!;
}

test("names its size, storage, drought release and price, and that it drowns nothing", () => {
	let text = panel(survey(), false).textContent ?? "";
	expect(text).toContain("25 ha junto al río");
	expect(text).toContain("Guarda 1.250.000 m³");
	expect(text).toContain("12.000.000");
	expect(text).toContain("No inunda nada construido");
	expect(text).toContain("Construir el embalse");
});

test("lists the homes and residents it floods and asks to flood them", () => {
	let lost = { buildings: ["a", "b"], homes: 3, residents: 1, roadTiles: 4 };
	let form = panel(survey(lost), true);
	expect(form.querySelector("[data-drowns]")!.textContent).toBe(
		"Inunda 3 viviendas con 1 vecino, 2 edificios y 4 tramos de calle",
	);
	expect(form.querySelector('button[value="build"]')!.textContent).toBe(
		"Inundar las viviendas y construir",
	);
});

test("says nothing of what it does not drown", () => {
	expect(drownedLine(SPANISH, survey({ lineTiles: 1 }).lost)).toBe("1 tramo de red");
});
