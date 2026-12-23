/**
 * The river basin offer in a real browser: it says how dirty the river comes in and from how many
 * residents, offers shares of the works with what each costs, shows the province's refusal in its
 * own terms, and gives way to what the agreement secures once the province accepts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { AgreementOf } from "~/app/services/simulation/agreements";

import { Simulation } from "~/app/services/simulation/engine";

import { BasinOffer, readBasinCommand } from "./basin-offer";
import { localeFor } from "./language";
import { createView } from "./view";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

/** A new city's view whose river comes in from 40,000 residents upstream treating half. */
function fouledView() {
	let view = createView(Simulation.create({ seed: "basin", width: 32, height: 32 }).snapshot());
	view.diagnostics = {
		...view.diagnostics,
		riverQuality: {
			profile: { start: 0, bod: [] },
			reaches: [],
			intakes: {},
			upstream: { bod: 11.6, agreedBod: 2.9, residents: 40_000, treated: 0.5, cost: 16_000_000 },
		},
	};
	return view;
}

/** The player's basin agreement, answered as `response` says. */
function agreement(
	view: ReturnType<typeof fouledView>,
	status: "active" | "rejected",
	response: AgreementOf<"river-basin">["response"],
): AgreementOf<"river-basin"> {
	return {
		id: "basin-1",
		kind: "river-basin",
		proposer: view.player,
		counterparty: "g-province",
		proposedAt: 0,
		status,
		monthsPaid: 0,
		shortfall: 0,
		terms: {
			province: "g-province",
			city: view.player,
			cost: 1_600_000_000,
			share: 0.5,
			years: 5,
		},
		response,
	} as AgreementOf<"river-basin">;
}

test("reads the river coming in and offers each share of the works with its cost", () => {
	let view = fouledView();
	result = render(<BasinOffer locale={SPANISH} view={view} />);
	let offer = result.container;

	expect(offer.textContent).toContain("Entra con 12 mg/L de materia orgánica");
	expect(offer.textContent).toContain("40.000 vecinos aguas arriba");
	expect(offer.querySelector("[data-basin-after]")!.textContent).toBe(
		"Con las obras, el río entraría con 3 mg/L (limpio).",
	);
	let shares = [...offer.querySelectorAll("[data-basin-share] label")].map((label) =>
		label.textContent?.replace(/\s+/g, " ").trim(),
	);
	expect(shares[0]).toMatch(/^30% · \$\s?4\.800\.000$/);
	expect(shares).toHaveLength(4);

	let data = new FormData(offer.querySelector("form")!);
	expect(readBasinCommand(data, view)).toEqual({
		type: "propose-agreement",
		actor: view.player,
		kind: "river-basin",
		share: 0.3,
		years: 5,
	});
});

test("shows the province's refusal in its terms, then what it secures once accepted", () => {
	let view = fouledView();
	view.agreements = {
		"basin-1": agreement(view, "rejected", {
			by: "g-province",
			accepted: false,
			reason: "city-discharges-raw",
			measured: 820,
			threshold: 41,
		}),
	};
	result = render(<BasinOffer locale={SPANISH} view={view} />);
	expect(result.container.textContent).toContain(
		"hoy salen 820 m³ por día sin tratar, y acepta hasta 41",
	);
	result.cleanup();

	view.agreements = {
		"basin-1": agreement(view, "active", {
			by: "g-province",
			accepted: true,
			reason: "co-funds-basin",
		}),
	};
	result = render(<BasinOffer locale={SPANISH} view={view} />);
	expect(result.container.querySelector("[data-basin-share]")).toBeNull();
	expect(result.container.textContent).toMatch(
		/la ciudad paga el 50%, \$\s133\.333 por mes durante 5 años/,
	);
});

test("stays out where the river comes in clean", () => {
	let view = fouledView();
	view.diagnostics.riverQuality!.upstream.residents = 0;
	result = render(<BasinOffer locale={SPANISH} view={view} />);
	expect(result.container.querySelector("[data-basin-offer]")).toBeNull();
});
