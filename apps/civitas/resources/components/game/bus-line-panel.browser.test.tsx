/**
 * The bus line panel in a real browser: how to draw before any junction, the engine's figures
 * for a drawn line with its price on the create button, the subsidy or the profit between costs
 * and fares, and the cue when traffic slows the buses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { BusLinePreview } from "~/app/services/simulation/bus-riders";

import { BusLinePanel, frequencyOf, headwayOf } from "./bus-line-panel";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

const DRAFT: BusLinePreview = {
	route: ["rs-1", "rs-2"],
	stops: ["rn-1", "rn-2", "rn-3", "rn-4"],
	km: 3.4,
	cycleMinutes: 32,
	buses: 4,
	purchase: 48_000_000,
	monthly: {
		crew: 1_800_000,
		fuel: 600_000,
		maintenance: 300_000,
		renewal: 500_000,
		total: 3_200_000,
	},
	fares: 2_100_000,
	subsidy: 1_100_000,
	ridersPerDay: 1_250,
	load: "fine",
	segments: [
		{ id: "rs-1", congested: false },
		{ id: "rs-2", congested: false },
	],
};

/** The panel's text with its non-breaking spaces read as plain ones. */
function text(element: Element | null | undefined): string {
	return (element?.textContent ?? "").replace(/\s/g, " ");
}

test("says how to draw before the first junction, and what comes next after it", () => {
	result = render(<BusLinePanel locale={SPANISH} headway={10} points={0} />);
	let panel = result.container.querySelector("[data-bus-line-panel]")!;
	expect(panel.textContent).toContain("Hacé clic en la esquina donde empieza la línea");
	expect([...panel.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
		"Preguntale a Nora",
	]);
	result.cleanup();
	result = render(<BusLinePanel locale={SPANISH} headway={10} points={1} />);
	panel = result.container.querySelector("[data-bus-line-panel]")!;
	expect(panel.textContent).toContain("Hacé clic en otra esquina");
	expect(panel.querySelector("[data-undo-point]")).not.toBeNull();
});

test("shows the engine's figures, the subsidy, and the buses' price on the create button", () => {
	result = render(<BusLinePanel locale={SPANISH} headway={10} points={2} draft={DRAFT} />);
	let panel = result.container.querySelector("[data-bus-line-panel]")!;
	let rows = [...panel.querySelectorAll("[data-bus-line-figures] > div")].map((row) => text(row));
	expect(rows).toEqual([
		"Recorrido3,4 km · 4 paradas",
		"Colectivos4",
		"Pasajeros1.250 por día",
		"Los colectivos vanbien",
		"Costo de operación$ 32.000 por mes",
		"Boletos$ 21.000 por mes",
		"Subsidio$ 11.000 por mes",
	]);
	expect(text(panel.querySelector('button[type="submit"]'))).toBe("Crear línea por $ 480.000");
	expect(panel.querySelector("select")!.value).toBe("10");
	expect(panel.querySelector("[data-bus-line-congested]")).toBeNull();
});

test("names a surplus as profit and warns where traffic slows the buses", () => {
	let busy = {
		...DRAFT,
		subsidy: -400_000,
		segments: [{ id: "rs-1", congested: true }],
	};
	result = render(<BusLinePanel locale={SPANISH} headway={10} points={2} draft={busy} />);
	let panel = result.container.querySelector("[data-bus-line-panel]")!;
	expect(text(panel.querySelector("[data-bus-line-subsidy]"))).toBe("Ganancia$ 4.000 por mes");
	expect(panel.querySelector("[data-bus-line-congested]")!.textContent).toBe(
		"El tránsito frena a los colectivos en los tramos en rojo.",
	);
});

test("offers to ask the streets advisor before any junction, and to accept or reject her line", () => {
	result = render(<BusLinePanel locale={SPANISH} headway={10} points={0} />);
	let ask = result.container.querySelector<HTMLButtonElement>("[data-ask-advisor]")!;
	expect(ask.textContent).toBe("Preguntale a Nora");
	expect(ask.disabled).toBe(false);
	result.cleanup();
	result = render(<BusLinePanel locale={SPANISH} headway={10} points={2} draft={DRAFT} proposed />);
	let panel = result.container.querySelector("[data-bus-line-panel]")!;
	expect(panel.querySelector("strong")?.textContent).toBe("Nora propone esta línea");
	expect(text(panel.querySelector('button[type="submit"]'))).toBe("Aceptar por $ 480.000");
	expect(panel.querySelector("[data-discard-line]")?.textContent).toBe("Rechazar");
	expect(panel.querySelector("[data-ask-advisor]")).toBeNull();
});

test("says why the advisor has no line, and waits on her answer", () => {
	result = render(
		<BusLinePanel locale={SPANISH} headway={10} points={0} asking reply="Sin cochera." />,
	);
	let panel = result.container.querySelector("[data-bus-line-panel]")!;
	expect(panel.querySelector<HTMLButtonElement>("[data-ask-advisor]")!.disabled).toBe(true);
	expect(panel.querySelector("[data-advisor-reply]")?.textContent).toBe("Nora: «Sin cochera.»");
	expect(panel.querySelector("[data-bus-line-refusal]")).toBeNull();
});

test("saves an edited line for what its new buses cost, and plays down a line nobody would ride", () => {
	result = render(
		<BusLinePanel
			locale={SPANISH}
			headway={10}
			points={2}
			draft={{ ...DRAFT, ridersPerDay: 0 }}
			editing="7 - Centro"
			price={0}
			refund={2_500_000}
			unused="Nadie vive a una caminata de sus paradas."
		/>,
	);
	let panel = result.container.querySelector("[data-bus-line-panel]")!;
	expect(panel.querySelector("strong")?.textContent).toBe("Editar la línea 7 - Centro");
	expect(text(panel.querySelector('button[type="submit"]'))).toBe("Guardar cambios");
	expect(panel.querySelector("[data-bus-line-unused]")?.textContent).toBe(
		"Nadie la usaría. Nadie vive a una caminata de sus paradas.",
	);
	expect(text(panel.querySelector("[data-bus-line-refund]"))).toBe(
		"Se venden los colectivos que sobran: recuperás $ 25.000.",
	);
	result.cleanup();
	result = render(
		<BusLinePanel
			locale={SPANISH}
			headway={10}
			points={2}
			draft={DRAFT}
			editing="7"
			price={12_000_000}
		/>,
	);
	panel = result.container.querySelector("[data-bus-line-panel]")!;
	expect(text(panel.querySelector('button[type="submit"]'))).toBe("Guardar cambios por $ 120.000");
	expect(panel.querySelector("[data-bus-line-unused]")).toBeNull();
	expect(panel.querySelector("[data-bus-line-refund]")).toBeNull();
});

test("opens a proposed line on the nearest headway the picker offers", () => {
	expect(headwayOf(6)).toBe(10);
	expect(headwayOf(4)).toBe(15);
	expect(headwayOf(2.5)).toBe(20);
	expect(headwayOf(0)).toBe(60);
});

test("turns a headway in minutes into the engine's buses an hour", () => {
	expect(frequencyOf(10)).toBe(6);
	expect(frequencyOf(3)).toBe(20);
	expect(frequencyOf(60)).toBe(1);
});
