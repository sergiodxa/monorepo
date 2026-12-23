/**
 * The dredge panel in a browser: it waits for the engine, says when the drag reaches no river,
 * and before paying lists the price, each stretch now and after, and the warning that the city's
 * outfalls would foul the bed again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { DredgeOutlook } from "~/app/services/simulation/river-quality";

import { DredgePanel } from "./dredge-panel";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

const OUTLOOK: DredgeOutlook = {
	from: 2,
	to: 4,
	columns: { from: 30, to: 44 },
	cost: 108_000,
	days: 90,
	lifted: 5_000,
	reaches: [
		{ reach: 2, now: 14.2, after: 6.5, grade: "fair" },
		{ reach: 3, now: 12, after: 5.1, grade: "fair" },
	],
	refouls: { years: 3.4, outfall: "b-outfall", neighbourhood: "Villa Crespo" },
};

/** The panel's buttons, by value. */
function choices(): string[] {
	return [...result!.container.querySelectorAll<HTMLButtonElement>("button[type=submit]")].map(
		(button) => button.value,
	);
}

test("waits for the engine's outlook, then says when the drag reaches no river", () => {
	result = render(
		<DredgePanel locale={SPANISH} dredging={{ from: 3, to: 9, answered: false, outlook: null }} />,
	);
	expect(result.container.textContent).toContain("Calculando");
	expect(choices()).toEqual(["cancel"]);
	result.cleanup();

	result = render(
		<DredgePanel locale={SPANISH} dredging={{ from: 3, to: 9, answered: true, outlook: null }} />,
	);
	expect(result.container.textContent).toContain("Ahí no hay río para dragar.");
	expect(choices()).toEqual(["cancel"]);
});

test("shows the price, each stretch before and after, and warns that the outfall fouls it again", () => {
	result = render(
		<DredgePanel
			locale={SPANISH}
			dredging={{ from: 30, to: 44, answered: true, outlook: OUTLOOK }}
		/>,
	);
	let panel = result.container;

	expect(panel.querySelector("[data-dredge-summary]")!.textContent).toContain("3 tramos de 100 m");
	expect(panel.querySelector("[data-dredge-summary]")!.textContent).toContain("90 días");
	expect(panel.querySelector("[data-dredge-effect]")!.textContent).toBe(
		"El tramo más sucio pasa de 14,2 a 6,5 mg/L de materia orgánica (aceptable).",
	);
	expect(panel.querySelector("details[data-dredge-reaches]")!.hasAttribute("open")).toBe(false);
	expect(panel.querySelector("[data-dredge-reaches]")!.textContent).toContain(
		"Tramo 3: 14,2 → 6,5",
	);
	expect(panel.querySelector("[data-dredge-refouls]")!.textContent).toBe(
		"Se vuelve a ensuciar en más o menos 3 años: la descarga de Villa Crespo sigue volcando.",
	);
	expect(choices()).toEqual(["build", "cancel"]);
});

test("says a clean river gains nothing, without listing stretches that do not change", () => {
	let clean: DredgeOutlook = {
		...OUTLOOK,
		reaches: [{ reach: 40, now: 2, after: 2, grade: "good" }],
		refouls: null,
	};
	result = render(
		<DredgePanel
			locale={SPANISH}
			dredging={{ from: 30, to: 44, answered: true, outlook: clean }}
		/>,
	);

	expect(result.container.querySelector("[data-dredge-effect]")!.textContent).toBe(
		"Acá el río ya está limpio: dragarlo no lo mejora.",
	);
	expect(result.container.querySelector("[data-dredge-reaches]")).toBeNull();
	expect(result.container.querySelector("[data-dredge-refouls]")).toBeNull();
});
