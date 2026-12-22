/**
 * The debt panel in a real browser: land bought in instalments sits beside the loans, with what
 * the city pays for it each month and what is left, and stays out of a city with none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { AgreementOf } from "~/app/services/simulation/agreements";

import { Simulation } from "~/app/services/simulation/engine";

import { DebtPanel } from "./debt-panel";
import { localeFor } from "./language";
import { createView } from "./view";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** A parcel bought by `to` over 60 months at $ 15.600 a month, with `paid` of them paid. */
function plan(id: string, to: string, paid: number): AgreementOf<"cession"> {
	return {
		id,
		kind: "cession",
		proposer: to,
		counterparty: "g-ar-ba",
		proposedAt: 0,
		status: "active",
		monthsPaid: paid,
		shortfall: 0,
		terms: {
			from: "g-ar-ba",
			to,
			territory: "t-ar-ba",
			tiles: [0],
			price: 75_000_000,
			asking: 75_000_000,
			months: 60,
			rate: 0.09,
			instalment: 1_560_000,
		},
	};
}

test("lists land in instalments beside the loans, with each month's sum and what is left", () => {
	let view = createView(
		Simulation.create({ seed: "debt-panel-test", width: 48, height: 32 }).snapshot(),
	);
	result = render(<DebtPanel view={view} locale={localeFor("es")} />);
	expect(result.container.querySelector("[data-land-plans]")).toBeNull();
	result.cleanup();

	view.agreements = { "a-1": plan("a-1", view.player, 10), "a-2": plan("a-2", view.player, 59) };
	result = render(<DebtPanel view={view} locale={localeFor("es")} />);
	expect(result.container.querySelector("[data-land-plans]")?.textContent).toMatch(
		/^Tierra en cuotas \(2 terrenos\)\$\s?31\.200 por mes · quedan \$\s?795\.600$/,
	);
});
