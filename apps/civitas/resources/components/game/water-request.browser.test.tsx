/**
 * The bulk-water request beside a reception station in a real browser: its choices and terms
 * before asking, what an agreement in force secures, and a refusal in the panel itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { AgreementOf } from "~/app/services/simulation/agreements";

import { localeFor } from "./language";
import { heldWater, waterAgreement, WaterRequest } from "./water-request";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

/** A bulk-water agreement for the player's city in `status`. */
function agreement(status: AgreementOf<"bulk-water">["status"]): AgreementOf<"bulk-water"> {
	return {
		id: "a-1",
		kind: "bulk-water",
		proposer: "g-city",
		counterparty: "g-ar-ba",
		proposedAt: 0,
		status,
		monthsPaid: 0,
		shortfall: 0,
		terms: {
			buyer: "g-city",
			seller: "g-ar-ba",
			capacity: 50_000,
			pricePerCubicMetre: 0.6,
			droughtCut: 0.2,
			years: 10,
		},
	};
}

test("offers a daily volume and a term, with the price and drought cut, before asking", () => {
	result = render(<WaterRequest locale={SPANISH} />);
	let form = result.container.querySelector<HTMLFormElement>("[data-agreement-request]")!;
	let data = new FormData(form);

	expect(form.textContent).toContain("Hasta 50.000 m³ por día");
	expect(form.textContent).toContain("Hasta 200.000 m³ por día");
	expect(data.get("capacity")).toBe("50000");
	expect(data.get("years")).toBe("10");
	expect(form.querySelector("[data-water-terms]")?.textContent).toMatch(
		/^A \$\s?0,60 por m³ entregado\. En una sequía regional, la entrega baja un 20 %\.$/,
	);
	expect(form.querySelector<HTMLButtonElement>("button")?.textContent).toBe("Pedir agua en bloque");
});

test("shows what an agreement in force secures instead of the form, and a refusal in red", () => {
	let held = heldWater(SPANISH, agreement("active"), "Provincia de Buenos Aires");
	result = render(
		<WaterRequest
			locale={SPANISH}
			held={held}
			answer={{ ok: false, text: "No hay quien venda" }}
		/>,
	);
	let form = result.container.querySelector<HTMLElement>("[data-agreement-request]")!;

	expect(form.querySelector("[data-agreement-held]")?.textContent).toMatch(
		/^Convenio con Provincia de Buenos Aires: hasta 50\.000 m³ por día durante 10 años/,
	);
	expect(form.querySelector("button")).toBeNull();
	let answer = form.querySelector<HTMLElement>("[data-agreement-answer]")!;
	expect(answer.textContent).toBe("No hay quien venda");
	expect(getComputedStyle(answer).color).toBe("rgb(179, 38, 30)");
});

test("finds the player's binding agreement and leaves out an ended one", () => {
	let view = { player: "g-city", agreements: { "a-1": agreement("ended") } };
	expect(waterAgreement(view)).toBeNull();
	view.agreements["a-1"] = agreement("proposed");
	expect(waterAgreement(view)?.status).toBe("proposed");
});
