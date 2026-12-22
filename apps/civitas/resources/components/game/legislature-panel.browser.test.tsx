/**
 * The Laws window's legislature in a real browser: an announced opposition bill opens onto its
 * case and a form for the player's own rate, a passed one onto its votes and the veto's price,
 * and both forms submit the fields the game reads into the engine's commands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { Bill } from "~/app/services/simulation/legislature";

import { WEEK } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";

import { readBillCommand } from "./bills";
import { localeFor } from "./language";
import { LegislaturePanel } from "./legislature-panel";
import { createView } from "./view";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** A founded city whose chamber holds one announced and one passed opposition bill. */
function viewWithOpposition() {
	let view = createView(
		Simulation.create({ seed: "legislature", width: 32, height: 24 }).snapshot(),
	);
	view.settings = { ...view.settings, legislature: "bills" };
	let chamber = Object.values(view.chambers).find((entry) => entry.government === view.player);
	let command = { type: "set-tax-rate", actor: view.player, tax: "business", rate: 0.05 } as const;
	let base = {
		chamber: chamber?.id ?? "",
		kind: "tax" as const,
		submittedAt: 0,
		votesAt: WEEK,
		command,
	};
	let announced: Bill = {
		...base,
		id: "bill-1",
		status: "announced",
		sponsor: "moderate-opposition",
		trigger: {
			kind: "deficit",
			net: -100_000,
			spending: 50_000,
			reserve: 100_000,
			reserveMonths: 12,
			deficitMonths: 3,
		},
		effect: { revenue: 1_000_000, disposableIncome: -50_000 },
	};
	let passed: Bill = {
		...base,
		id: "bill-2",
		status: "passed",
		sponsor: "hard-opposition",
		enactsAt: 2 * WEEK,
		tally: { yes: 36, required: 31 },
		votes: [{ bloc: "hard-opposition", seats: 16, yes: true, reason: "sponsor" }],
	};
	view.bills = { [announced.id]: announced, [passed.id]: passed };
	return view;
}

describe("LegislaturePanel", () => {
	test("offers the player's own rate against an announced bill and the veto on a passed one", async () => {
		let view = viewWithOpposition();
		result = render(<LegislaturePanel view={view} locale={localeFor("es")} />);
		for (let details of result.container.querySelectorAll("details")) details.open = true;

		let counter = result.container.querySelector<HTMLButtonElement>('button[value="counter"]');
		let veto = result.container.querySelector<HTMLButtonElement>('button[value="veto"]');
		expect(counter?.textContent).toBe("Mandar mi proyecto");
		expect(veto?.textContent).toBe("Vetar−3 de aprobación");
		let spanish = localeFor("es");
		expect(result.container.textContent).toContain(
			"La ciudad gasta más de lo que recauda hace 3 meses; la reserva alcanza para 2 meses y piden 12.",
		);
		expect(result.container.textContent).toContain(
			`+\u2060${spanish.money(10_000)}/mes al tesoro−\u2060${spanish.money(500)}/mes por hogar`,
		);
		expect(result.container.textContent).toContain("La Legislatura puede insistir con");
		let chips = [...result.container.querySelectorAll<HTMLElement>("[data-tone]")];
		expect(chips.map((chip) => chip.dataset.tone)).toEqual(["up", "down"]);
		expect(getComputedStyle(chips[0] as HTMLElement).color).toBe("rgb(26, 107, 50)");
		expect(result.container.querySelectorAll('svg[role="img"] circle').length).toBeGreaterThan(30);

		let counterForm = counter?.form;
		let vetoForm = veto?.form;
		if (!counterForm || !vetoForm) throw new Error("each action sits in its own form");
		expect(readBillCommand(new FormData(counterForm), "counter", view)).toMatchObject({
			type: "set-tax-rate",
			tax: "business",
		});
		expect(readBillCommand(new FormData(vetoForm), "veto", view)).toEqual({
			type: "veto-bill",
			actor: view.player,
			bill: "bill-2",
		});
	});

	test("shows nothing when the player governs by decree", () => {
		let view = viewWithOpposition();
		view.settings = { ...view.settings, legislature: "decree" };
		result = render(<LegislaturePanel view={view} locale={localeFor("en")} />);

		expect(result.container.textContent).toBe("");
	});
});
