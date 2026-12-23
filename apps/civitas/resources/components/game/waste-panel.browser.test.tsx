/**
 * The waste panel in a real browser: starting collection in a game without it, the regional
 * quote beside the city's own, ending the agreement at once or behind a confirmation that names
 * what goes uncollected, and asking the region back once it has ended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { AgreementOf } from "~/app/services/simulation/agreements";
import type { WasteReport } from "~/app/services/simulation/waste";

import { localeFor } from "./language";
import { WastePanel, wasteAgreement, wasteCollected, wasteShortfall } from "./waste-panel";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

/** A day's report where the city's trucks collect `capacity` of 60 t and one landfill has room. */
function report(capacity: number, fill = 0.2): WasteReport {
	return {
		made: 60,
		collected: capacity,
		regional: 60 - capacity,
		backlog: 0,
		districts: [],
		depots: [],
		sites: [
			{ building: "b-1", type: "landfill", fill, yearsLeft: 9, received: capacity, monthly: 0 },
		],
		capacity,
		quote: { regional: 144_000, own: 117_000 },
		regionalService: true,
		plants: [],
		sorted: 0,
		burned: 0,
		dirt: {},
		dirtShare: 0,
	};
}

const AGREEMENT = {
	id: "ag-1",
	kind: "waste-collection",
	status: "active",
	terms: { provider: "g-province", client: "g-city", pricePerTonne: 80 },
} as unknown as AgreementOf<"waste-collection">;

/** The panel's text with its non-breaking spaces read as plain ones. */
function text(element: Element | null | undefined): string {
	return (element?.textContent ?? "").replace(/\s/g, " ");
}

test("offers to start collecting in a game without it, saying the province keeps it a month", () => {
	result = render(
		<WastePanel locale={SPANISH} collected={false} report={null} agreement={null} provider="" />,
	);
	let panel = result.container.querySelector("[data-waste-panel]")!;
	expect(panel.querySelector("button")!.textContent).toBe(
		"Empezar a recoger la basura de la ciudad",
	);
	expect(panel.textContent).toContain("La provincia la sigue recogiendo 30 días");
});

test("compares the region's price with the city's own and ends the agreement at once when covered", () => {
	result = render(
		<WastePanel
			locale={SPANISH}
			collected
			report={report(60)}
			agreement={AGREEMENT}
			provider="Provincia"
		/>,
	);
	let panel = result.container.querySelector("[data-waste-panel]")!;
	expect(text(panel.querySelector("[data-waste-quote]"))).toBe(
		"La región cobra $ 144.000 por mes · un servicio propio costaría $ 117.000",
	);
	expect(text(panel.querySelector('[data-action="end"] span'))).toBe(
		"Provincia recoge lo que no recogen los camiones de la ciudad, a $ 80 la tonelada, y lo cobra cada mes.",
	);
	expect(panel.querySelector("[data-waste-confirm]")).toBeNull();
	expect(panel.querySelector('button[value="end"]')!.textContent).toBe("Terminar el acuerdo");
});

test("asks before ending it when the trucks fall short, naming the tonnes left behind", () => {
	result = render(
		<WastePanel
			locale={SPANISH}
			collected
			report={report(23)}
			agreement={AGREEMENT}
			provider="Provincia"
		/>,
	);
	let confirm = result.container.querySelector<HTMLDetailsElement>("[data-waste-confirm]")!;
	expect(confirm.open).toBe(false);
	expect(confirm.querySelector("[data-waste-shortfall]")!.textContent).toBe(
		"Los camiones de la ciudad dejarían 37 t por día sin recoger.",
	);
	expect(confirm.querySelector('button[value="end"]')!.textContent).toBe("Terminarlo igual");
});

test("counts everything as left behind when no site has room", () => {
	expect(wasteShortfall(report(60, 1))).toBe(60);
	expect(wasteShortfall(report(60))).toBe(0);
});

test("asks the region back once the agreement has ended", () => {
	result = render(
		<WastePanel locale={SPANISH} collected report={report(60)} agreement={null} provider="" />,
	);
	let panel = result.container.querySelector("[data-waste-panel]")!;
	expect(text(panel.querySelector("[data-waste-quote]"))).toBe(
		"El servicio propio cuesta $ 117.000 por mes",
	);
	expect(panel.querySelector('button[value="ask-back"]')!.textContent).toBe(
		"Pedirle a la región que vuelva a recoger",
	);
});

test("counts collection as started once an older save's start brings the region's agreement", () => {
	let view = {
		player: "g-city",
		settings: { waste: "off" },
		diagnostics: { waste: null },
		agreements: { "ag-1": { ...AGREEMENT, status: "proposed" } },
	} as unknown as Parameters<typeof wasteCollected>[0];
	expect(wasteCollected(view)).toBe(true);
	expect(wasteAgreement(view)?.id).toBe("ag-1");
	expect(wasteCollected({ ...view, agreements: {} })).toBe(false);
});

test("offers no way to end the agreement before the first day's report says what it would leave", () => {
	result = render(
		<WastePanel
			locale={SPANISH}
			collected
			report={null}
			agreement={AGREEMENT}
			provider="Provincia"
		/>,
	);
	let panel = result.container.querySelector("[data-waste-panel]")!;
	expect(panel.textContent).toContain("Recolección regional de residuos");
	expect(panel.querySelector('button[value="end"]')).toBeNull();
});

test("names the region's price alone when the city's own service has no price", () => {
	let unpriced = { ...report(60), quote: { regional: 144_000, own: null } };
	result = render(
		<WastePanel
			locale={SPANISH}
			collected
			report={unpriced}
			agreement={AGREEMENT}
			provider="Provincia"
		/>,
	);
	expect(text(result.container.querySelector("[data-waste-quote]"))).toBe(
		"La región cobra $ 144.000 por mes",
	);
});
