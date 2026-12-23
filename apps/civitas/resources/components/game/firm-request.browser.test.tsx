/**
 * The firm request's card in a browser: it names the offer, lists what it brings, and carries the
 * three answers the page reads by value, so a player can site, defer or refuse it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { AgreementOf } from "~/app/services/simulation/agreements";

import { FirmRequestCard } from "./firm-request";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const REQUEST = {
	id: "agreement-1",
	kind: "firm-request",
	proposer: "firm-private-university",
	counterparty: "g-ar-caba",
	status: "proposed",
	terms: {
		request: "private-university",
		firm: "firm-private-university",
		grantee: "g-ar-caba",
		building: "privateUniversity",
		expiresAt: 3 * 525_600,
		seats: 2_000,
		jobs: 150,
		programmes: ["economics-law", "computing", "medicine"],
		paying: 18_000,
	},
} as unknown as AgreementOf<"firm-request">;

test("names the firm's offer and offers to site it, set it aside or refuse it", () => {
	result = render(<FirmRequestCard locale={localeFor("es")} agreement={REQUEST} />);

	let form = result.container.querySelector<HTMLFormElement>("form[data-firm-request]")!;
	expect(form.querySelector("strong")!.textContent).toBe(
		"Una empresa quiere abrir una universidad privada en la ciudad",
	);
	expect(form.textContent).toContain("Contaduría o abogacía");
	expect(form.textContent).toContain("150 puestos de trabajo");
	expect(
		[...form.querySelectorAll<HTMLButtonElement>("button[type=submit]")].map(
			(button) => button.value,
		),
	).toEqual(["site", "later", "decline"]);
});
