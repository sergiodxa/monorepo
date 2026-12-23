/**
 * The well offers in a browser: each row names its site and the water the ground gives there,
 * marks the cheapest, and carries the building, site and connection the page places.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { WellOption } from "~/app/services/simulation/well-offers";

import { localeFor } from "./language";
import { WellOffersPanel } from "./well-offers";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const OFFERS: WellOption[] = [
	{
		building: "wellField",
		site: { x: 12, y: 30 },
		choice: "richest",
		yield: 0.9,
		capacity: 1_000,
		construction: 40_000_000,
		main: 6_000_000,
		cost: 46_000_000,
		monthly: 900_000,
		tenYears: 154_000_000,
	},
	{
		building: "wellField",
		site: { x: 40, y: 18 },
		choice: "near",
		yield: 0.5,
		capacity: 1_000,
		construction: 40_000_000,
		main: 1_000_000,
		cost: 41_000_000,
		monthly: 900_000,
		tenYears: 149_000_000,
	},
];

test("lists each well with the water its ground gives, cheapest first, ready to place", () => {
	result = render(<WellOffersPanel locale={localeFor("es")} offers={OFFERS} />);

	let rows = [...result.container.querySelectorAll<HTMLFormElement>("form[data-well]")];
	expect(rows.map((row) => row.dataset.well)).toEqual(["richest", "near"]);
	expect(rows[0]!.querySelector("[data-well-cheapest]")).not.toBeNull();
	expect(rows[1]!.querySelector("[data-well-cheapest]")).toBeNull();
	expect(rows[0]!.textContent).toContain("Da 900 de 1.000 m³ por día");
	let data = new FormData(rows[1]!);
	expect([data.get("building"), data.get("x"), data.get("y"), data.get("connect")]).toEqual([
		"wellField",
		"40",
		"18",
		"true",
	]);
});

test("shows nothing for a town with no aquifer to drill", () => {
	result = render(<WellOffersPanel locale={localeFor("es")} offers={[]} />);
	expect(result.container.querySelector("[data-wells]")).toBeNull();
});
