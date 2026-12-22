/**
 * The land value view in a real browser: a ramp that keeps its order for colour-blind players,
 * a key naming its ends and unpriced land, and a card with the price, what raises it and what
 * lowers it, one line per kind, naming a lone source and counting many.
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
import {
	LandValueCard,
	LandValueLegend,
	RAMP,
	REASONS_SHOWN,
	landReasons,
	landValueColor,
	landValueRange,
} from "./land-value-view";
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
	test("unpriced land gets no tint, and the ramp runs dark violet (cheap) to yellow (dear)", () => {
		let range = { min: 0.5, max: 1 };
		expect(landValueColor(0, range)).toBeNull();
		expect(landValueColor(0.2, { min: 0, max: 0 })).toBeNull();
		expect(landValueColor(0.5, range)).toBe("rgba(68, 1, 84, 0.85)");
		expect(landValueColor(1, range)).toBe("rgba(253, 231, 37, 0.85)");
		expect(landValueColor(2, range)).toBe("rgba(253, 231, 37, 0.85)");
	});

	test("a city whose prices sit close together still spans the whole ramp", () => {
		let range = landValueRange({
			use: "homes",
			cell: 4,
			columns: 3,
			rows: 1,
			values: new Float32Array([0, 0.9, 1]),
		});
		expect(range.min).toBeCloseTo(0.9);
		expect(range.max).toBe(1);
		expect(landValueColor(0.9, range)).toBe("rgba(68, 1, 84, 0.85)");
	});

	test("the ramp grows lighter at every stop, so its order survives colour blindness and grey", () => {
		let lightness = RAMP.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);
		for (let index = 1; index < lightness.length; index++) {
			expect(lightness[index]).toBeGreaterThan(lightness[index - 1]!);
		}
	});
});

describe("landReasons", () => {
	test("one line per kind of thing nearby, summed, split into what raises and lowers it", () => {
		let { raises, lowers, more } = landReasons(LOCALE, VIEW, VALUE);
		expect(raises.map((reason) => reason.label)).toEqual(["Plazas cerca · 3"]);
		expect(raises[0]?.amount).toBeCloseTo(0.17);
		expect(lowers.map((reason) => reason.label)).toEqual(["Ruido · Fábrica"]);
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
		let { raises, lowers, more } = landReasons(LOCALE, VIEW, {
			...VALUE,
			effects: kinds.map((kind, index) => ({ kind, amount: 0.1 - index * 0.01 })),
		});
		expect(raises).toHaveLength(REASONS_SHOWN);
		expect(lowers).toHaveLength(0);
		expect(more).toBe(kinds.length - REASONS_SHOWN);
	});
});

describe("LandValueCard", () => {
	test("the price, then what raises it and what lowers it, in plain words", () => {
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
		expect([...card.querySelectorAll("h3")].map((heading) => heading.textContent)).toEqual([
			"Lo que lo sube",
			"Lo que lo baja",
		]);
		expect(card.querySelector("[data-reason-jobs]")?.textContent).toBe("Trabajo a mano");
		expect(card.textContent).not.toMatch(/topes|alquiler de la ciudad/);
	});

	test("land no job reaches says it has no price yet, with no reasons", () => {
		result = render(
			<div mix={[hudTheme(), css({ position: "relative", blockSize: "20rem" })]}>
				<LandValueCard
					value={{ ...VALUE, base: 0, value: 0, perSquareMeter: 0 }}
					use="homes"
					view={VIEW}
					locale={LOCALE}
					at={{ left: 10, top: 10 }}
				/>
			</div>,
		);
		let card = result.container.querySelector<HTMLElement>("[data-land-value-card]")!;
		expect(card.querySelector("[data-land-unvalued]")?.textContent).toBe(
			"Todavía sin precio: desde acá no se llega a ningún trabajo.",
		);
		expect(card.querySelector("[data-reason]")).toBeNull();
	});
});

describe("LandValueLegend", () => {
	test("names the scale's ends and the unpriced hatch, the ramp drawn cheap to dear", () => {
		result = render(
			<div mix={hudTheme()}>
				<LandValueLegend locale={LOCALE} />
			</div>,
		);
		let legend = result.container.querySelector<HTMLElement>("[data-land-legend]")!;
		expect(legend.textContent).toBe("Valor del sueloBaratoCaroTodavía sin precio");
		let ramp = legend.querySelector<HTMLElement>("[data-land-ramp]")!;
		expect(getComputedStyle(ramp).backgroundImage).toMatch(
			/^linear-gradient\(to right, rgb\(68, 1, 84\).*rgb\(253, 231, 37\)\)$/,
		);
		expect(ramp.getBoundingClientRect().width).toBeGreaterThan(80);
	});
});
