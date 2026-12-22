/**
 * The land value view in a real browser: the tint runs from clear on worthless land to the ramp's
 * darkest on the city's best, and the card at the cursor gives access to jobs apart from the
 * nearby reasons, one line per kind, naming a lone source, counting many and keeping the list short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { LandValue } from "~/app/services/simulation/land-value";

import type { WorldView } from "./view";

import { hudTheme } from "./hud";
import { LandValueCard, REASONS_SHOWN, landReasons, landValueColor } from "./land-value-view";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

const LOCALE = localeFor("es");

/** A view holding only a factory, which the card names as a source. */
const VIEW = {
	buildings: new Map([["factory-1", { id: "factory-1", type: "factory" }]]),
} as unknown as WorldView;

/** A home lot near three parks and the factory's noise. */
const VALUE: LandValue = {
	base: 0.05,
	raise: 0.2,
	lower: 0.1,
	value: 0.054,
	perSquareMeter: 0.27,
	effects: [
		{ kind: "park", source: "park-1", amount: 0.1 },
		{ kind: "noise", source: "factory-1", amount: -0.08 },
		{ kind: "park", source: "park-2", amount: 0.05 },
		{ kind: "park", source: "park-3", amount: 0.02 },
	],
};

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

describe("landValueColor", () => {
	test("worthless land stays clear and the best land takes the ramp's last stop", () => {
		expect(landValueColor(0, 1)).toBeNull();
		expect(landValueColor(0.2, 0)).toBeNull();
		expect(landValueColor(1, 1)).toBe("rgba(68, 1, 84, 0.55)");
		expect(landValueColor(2, 1)).toBe("rgba(68, 1, 84, 0.55)");
		expect(landValueColor(0.000_1, 1)).toBe("rgba(253, 231, 37, 0.55)");
	});
});

describe("landReasons", () => {
	test("one line per kind of thing nearby, summed, largest first", () => {
		let { reasons, more } = landReasons(LOCALE, VIEW, VALUE);
		expect(reasons.map((reason) => reason.label)).toEqual(["Plazas cerca · 3", "Ruido · Fábrica"]);
		expect(reasons[0]?.amount).toBeCloseTo(0.17);
		expect(reasons[1]?.amount).toBe(-0.08);
		expect(more).toBe(0);
	});

	test("a place with many kinds of reason lists the largest and counts the rest", () => {
		let kinds = [
			"park",
			"school-or-clinic",
			"water-edge",
			"busy-street",
			"air",
			"potholes",
		] as const;
		let { reasons, more } = landReasons(LOCALE, VIEW, {
			...VALUE,
			effects: kinds.map((kind, index) => ({ kind, amount: 0.1 - index * 0.01 })),
		});
		expect(reasons).toHaveLength(REASONS_SHOWN);
		expect(more).toBe(kinds.length - REASONS_SHOWN);
	});
});

describe("LandValueCard", () => {
	test("shows the rent to the cent and colours gains green and losses red", () => {
		result = render(
			<div mix={[hudTheme(), css({ position: "relative", blockSize: "20rem" })]}>
				<LandValueCard
					value={VALUE}
					use="homes"
					view={VIEW}
					locale={LOCALE}
					at={{ left: 10, top: 10 }}
				/>
			</div>,
		);
		let card = result.container.querySelector<HTMLElement>("[data-land-value-card]")!;
		expect(card.querySelector("strong")?.textContent).toMatch(/0,27/);
		let amounts = [...card.querySelectorAll("[data-reason] span:last-child")];
		expect(amounts.map((amount) => amount.textContent)).toEqual(["+17%", "−8%"]);
		expect(getComputedStyle(amounts[1]!).color).toBe("rgb(201, 42, 42)");
		expect(card.querySelector("[data-reasons-more]")).toBeNull();
		expect(card.querySelector("[data-land-base]")?.textContent).toBe(
			"El acceso a empleos suma 5% al alquiler de la ciudad",
		);
		expect(card.querySelector("[data-land-total]")?.textContent).toBe(
			"En total, con los topes: +20% y −10%",
		);
	});
});
