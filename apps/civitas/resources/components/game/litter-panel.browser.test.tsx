/**
 * The Laws window's street cleaning block in a real browser: every level's cost with the ones in
 * force marked, bins' one-off cost beside their monthly one, and the dirtiest street with its
 * cause, its facts and a button to see it on the map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { LitterReport } from "~/app/services/simulation/litter";

import { Simulation } from "~/app/services/simulation/engine";

import { localeFor } from "./language";
import { LitterLegend, LitterPanel } from "./litter-view";
import { applyChanges, createView } from "./view";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

/** A city with one street the player built, and its view with that street's segment. */
function streetCity() {
	let simulation = Simulation.create({ seed: "litter-test", width: 48, height: 32 });
	let view = createView(simulation.snapshot());
	simulation.execute({
		type: "build-road",
		actor: view.player,
		from: { x: 20, y: 6 },
		to: { x: 20, y: 12 },
	});
	applyChanges(view, simulation.takeChanges());
	let segment = Object.values(view.roads.segments).find((entry) => entry.owner !== "")!;
	return { view, segment };
}

/** A litter report with `segment` the dirtiest street at `dirt`, short of sweepers. */
function report(segment: string, dirt: number): LitterReport {
	return {
		sweeping: "basic",
		bins: "few",
		campaign: false,
		habit: 0.5,
		habitTarget: 0.45,
		schooled: 0,
		costs: { sweeping: 1_200, bins: 80, campaign: 0 },
		levelCosts: {
			sweeping: { none: 0, basic: 1_200, standard: 2_400, intensive: 3_360 },
			bins: {
				few: { monthly: 80, install: 0 },
				enough: { monthly: 160, install: 9_600 },
				many: { monthly: 240, install: 19_200 },
			},
			campaign: 300,
		},
		campaignPaysIn: null,
		share: 0.18,
		dirt: { "4": dirt },
		segments: { [segment]: dirt },
		coverage: {},
		dirtiest: {
			segment,
			street: "NS20",
			district: 4,
			neighbourhood: "",
			dirt,
			cause: "under-swept",
			shops: 6,
			busStop: true,
			sweptEveryDays: 3,
			binsShare: 0.5,
			habit: 0.5,
		},
	};
}

/** The `<select>` named `name` in `form`; a missing one fails the test. */
function select(form: HTMLFormElement, name: string): HTMLSelectElement {
	let found = form.querySelector(`select[name=${name}]`);
	if (!(found instanceof HTMLSelectElement)) throw new Error(`no ${name} select`);
	return found;
}

/** The text of the cost row marked `attribute`, spaces collapsed. */
function costRow(attribute: string): { text: string; weight: string } {
	let row = result!.container.querySelector<HTMLElement>(`[${attribute}]`)!;
	return {
		text: row.textContent!.replace(/\s+/g, " ").trim(),
		weight: getComputedStyle(row).fontWeight,
	};
}

test("prices every level beside the ones in force, and names the dirtiest street", () => {
	let { segment, view } = streetCity();
	view.diagnostics = { ...view.diagnostics, litter: report(segment.id, 0.46) };
	result = render(<LitterPanel locale={SPANISH} view={view} />);
	let panel = result.container;

	expect(panel.querySelector("details[data-litter-costs]")!.hasAttribute("open")).toBe(false);
	expect(costRow('data-sweeping="basic"').weight).toBe("800");
	expect(costRow('data-sweeping="standard"').weight).not.toBe("800");
	expect(costRow('data-sweeping="standard"').text).toMatch(/^Barrido normal\s?\$\s2\.400 por mes$/);
	expect(costRow('data-bins="enough"').text).toMatch(
		/^Cestos suficientes\s?\$\s160 por mes \+ \$\s9\.600 una vez$/,
	);
	expect(panel.querySelector("[data-campaign-pays]")).toBeNull();
	let dirtiest = panel.querySelector("[data-litter-dirtiest]")!.textContent!;
	expect(dirtiest).toContain("(46%): los barrenderos no dan abasto.");
	expect(dirtiest).toContain("barrida cada 3 días · 50% de los cestos que necesita");
	expect(panel.querySelector("[data-litter-show]")).not.toBeNull();
});

test("stays out of a game that keeps no litter, and the legend follows its view", () => {
	let { segment, view } = streetCity();
	result = render(<LitterPanel locale={SPANISH} view={view} />);
	expect(result.container.querySelector("[data-litter-panel]")).toBeNull();
	result.cleanup();

	view.diagnostics = { ...view.diagnostics, litter: report(segment.id, 0.46) };
	result = render(<LitterLegend locale={SPANISH} view={view} shown={false} />);
	expect(result.container.querySelector("[data-litter-legend]")).toBeNull();
	result.cleanup();
	result = render(<LitterLegend locale={SPANISH} view={view} shown />);
	expect(result.container.querySelector("[data-litter-legend]")!.textContent).toContain(
		"18% en promedio donde vive la gente",
	);
});

test("offers each neighbourhood the city's level or its own, each with its monthly cost", () => {
	let { segment, view } = streetCity();
	let litter = report(segment.id, 0.46);
	litter.coverage = {
		"4": {
			neighbourhood: "Palermo",
			sweeping: { have: 1.5, need: 3, level: "standard", own: true },
			bins: { have: 20, need: 40, level: "few", own: false },
			costs: {
				sweeping: { none: 0, basic: 300, standard: 600, intensive: 840 },
				bins: {
					few: { monthly: 20, install: 0 },
					enough: { monthly: 40, install: 8_000 },
					many: { monthly: 60, install: 16_000 },
				},
			},
		},
	};
	view.diagnostics = { ...view.diagnostics, litter };
	result = render(<LitterPanel locale={SPANISH} view={view} />);
	let form = result.container.querySelector<HTMLFormElement>('[data-litter-district="Palermo"]')!;

	expect(form.textContent).toContain("Palermo · 46% de basura");
	expect(form.textContent).toContain("Barrenderos: 1,5 de 3 que necesita · cestos: 20 de 40");
	let sweeping = select(form, "sweeping");
	expect(sweeping.value).toBe("standard");
	expect(sweeping.options[0]!.textContent).toBe("Igual que la ciudad (Barrido básico)");
	let bins = select(form, "bins");
	expect(bins.value).toBe("");
	expect(bins.options[2]!.textContent).toMatch(
		/^Cestos suficientes · \$\s40 por mes \+ \$\s8\.000 una vez$/,
	);
});
