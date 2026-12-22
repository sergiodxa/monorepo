/**
 * The request to join the region's grid beside a grid contract L in a real browser: what the
 * grantor asks against what the city draws, the term, and its answer in the panel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { AgreementOf } from "~/app/services/simulation/agreements";

import {
	InterconnectionRequest,
	interconnectionAnswer,
	latestInterconnection,
} from "./interconnection-request";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

/** A request to join the grid, proposed at minute `at`, answered as `accepted` with `measured` kW. */
function request(at: number, accepted: boolean, measured: number): AgreementOf<"interconnection"> {
	return {
		id: `a-${at}`,
		kind: "interconnection",
		proposer: "g-city",
		counterparty: "g-ar-ba",
		proposedAt: at,
		status: accepted ? "active" : "rejected",
		response: {
			by: "g-ar-ba",
			accepted,
			reason: accepted ? "demand-covers" : "demand-short",
			measured,
			threshold: 100_000,
		},
		monthsPaid: 0,
		shortfall: 0,
		terms: {
			grantor: "g-ar-ba",
			grantee: "g-city",
			technology: "regional-interconnection",
			months: 120,
		},
	};
}

test("says what the grantor asks against what the city draws, with a term to choose", () => {
	result = render(
		<InterconnectionRequest
			locale={SPANISH}
			grantor="la Provincia"
			threshold={100_000}
			demand={42_400}
		/>,
	);
	let form = result.container.querySelector<HTMLFormElement>("[data-agreement-request]")!;

	expect(form.textContent).toContain("Acepta cuando la ciudad ya consume 100 MW.");
	expect(form.querySelector("[data-interconnection-demand]")?.textContent).toBe(
		"Hoy la ciudad consume 42 MW",
	);
	expect(new FormData(form).get("years")).toBe("10");
	expect(form.querySelector("button")?.textContent).toBe("Pedirle a la Provincia que nos conecte");
});

test("answers a refusal with what the city draws, and finds the latest request", () => {
	let view = {
		player: "g-city",
		agreements: { "a-1": request(1, false, 30_000), "a-2": request(2, false, 42_000) },
	};
	let latest = latestInterconnection(view);

	expect(latest?.id).toBe("a-2");
	expect(interconnectionAnswer(SPANISH, latest, "la Provincia")).toEqual({
		ok: false,
		text: "la Provincia no acepta todavía: la ciudad consume 42 MW y pide 100 MW",
	});
	expect(interconnectionAnswer(SPANISH, request(3, true, 120_000), "la Provincia")?.ok).toBe(true);
});
