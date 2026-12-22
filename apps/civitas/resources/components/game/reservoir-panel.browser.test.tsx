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
import { drownedLine, feederEnd, ReservoirPanel } from "./reservoir-panel";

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
function panel(summary: ReservoirSummary, floodsHomes: boolean, rightOfWay = 0): HTMLElement {
	result = render(
		<ReservoirPanel
			summary={summary}
			cost={12_000_000}
			rightOfWay={rightOfWay}
			floodsHomes={floodsHomes}
			locale={SPANISH}
		/>,
	);
	return result.container.querySelector<HTMLElement>("[data-reservoir-panel]")!;
}

test("names its size, storage, drought release and price, and that it drowns nothing", () => {
	let text = panel(survey(), false).textContent ?? "";
	expect(text).toContain("Embalse de 25 ha");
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

test("names the main that fills a basin away from the river, and where it meets the basin", () => {
	let summary = { ...survey(), feeder: { from: { x: 2, y: 50 }, length: 4_200, cost: 147_000 } };
	expect(panel(summary, false).querySelector("[data-feeder]")!.textContent).toMatch(
		/^Lo llena una cañería de 4,2 km desde el río, por \$\s147\.000$/,
	);
	expect(feederEnd({ x: 2, y: 50 }, { x: 10, y: 10, width: 20, height: 20 })).toEqual({
		x: 10,
		y: 30,
	});
});

test("names the right of way inside the price, since the status line stays quiet while the panel is up", () => {
	expect(panel(survey(), false, 7_360).querySelector("[data-cost]")!.textContent).toMatch(
		/^Cuesta \$\s12\.000\.000, de los que \$\s7\.360 son servidumbre de paso$/,
	);
	expect(panel(survey(), false).querySelector("[data-cost]")!.textContent).toMatch(
		/^Cuesta \$\s12\.000\.000$/,
	);
});
