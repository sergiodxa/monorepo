/**
 * The ground tool's panel in a real browser: the mode picked, the engine's figures and held
 * tiles by reason, and the price on the button, disabled in red when the city cannot pay it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { ShapeSummary } from "~/app/services/simulation/commands";

import { localeFor } from "./language";
import { ShapePanel } from "./shape-panel";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

const AREA = { x: 10, y: 10, width: 4, height: 3 };

const SUMMARY: ShapeSummary = {
	slope: [
		{ x: 9, y: 10 },
		{ x: 14, y: 10 },
	],
	raised: [{ x: 10, y: 10 }],
	lowered: [{ x: 11, y: 10 }],
	blocked: [
		{ x: 12, y: 11, reason: "building" },
		{ x: 13, y: 11, reason: "road" },
		{ x: 13, y: 12, reason: "road" },
	],
	cut: 1_200,
	fill: 800,
	reclaimed: 0,
	relaid: 40,
};

/** The element `selector` names inside the panel. */
function one<Element extends HTMLElement = HTMLElement>(selector: string): Element {
	let element = result?.container.querySelector<Element>(selector);
	if (element == null) throw new Error(`Nothing matches ${selector}`);
	return element;
}

test("shows the engine's figures, the held tiles by reason and the price on the button", () => {
	result = render(
		<ShapePanel
			locale={SPANISH}
			mode="level"
			area={AREA}
			elevation={14}
			step={2}
			summary={SUMMARY}
			price={56_000}
		/>,
	);
	expect(one("strong").textContent).toBe("Mover tierra en 4×3");
	expect(one('[data-shape-mode="level"]').getAttribute("aria-pressed")).toBe("true");
	expect(one('[data-shape-mode="raise"]').getAttribute("aria-pressed")).toBe("false");
	expect(one<HTMLInputElement>("[data-grade-height]").value).toBe("14");
	let figures = one("[data-shape-figures]").textContent ?? "";
	expect(figures).toContain("Se cava1.200 m³");
	expect(figures).toContain("Talud alrededor2 parcelas");
	expect(figures).not.toContain("Se le gana al agua");
	expect(one("[data-shape-blocked] > span").textContent).toBe("3 parcelas quedan como están:");
	expect(
		[...result!.container.querySelectorAll("[data-shape-block]")].map((item) => item.textContent),
	).toEqual(["debajo de una calle (2)", "debajo de un edificio (1)"]);
	let apply = one<HTMLButtonElement>("[data-shape-apply]");
	expect(apply.textContent?.replace(/\s/g, " ")).toBe("Nivelar por $ 56.000");
	expect(apply.disabled).toBe(false);
});

test("keeps the price on a disabled red button while the city cannot pay it", () => {
	result = render(
		<ShapePanel
			locale={SPANISH}
			mode="raise"
			area={AREA}
			elevation={14}
			step={2}
			price={56_000}
			balance={20_000}
		/>,
	);
	let apply = one<HTMLButtonElement>("[data-shape-apply]");
	expect(apply.textContent?.replace(/\s/g, " ")).toBe("Subir por $ 56.000");
	expect(apply.disabled).toBe(true);
	expect(getComputedStyle(apply).color).not.toBe(getComputedStyle(one("strong")).color);
	expect(one("[data-shape-short]").textContent?.replace(/\s/g, " ")).toBe(
		"No alcanza: la ciudad tiene $ 20.000.",
	);
	expect(result.container.querySelector("[data-grade-height]")).toBeNull();
	expect(result.container.textContent).toContain("Sube el área un escalón de 2 m.");
});

test("says a refusal in words and offers no price to pay", () => {
	result = render(
		<ShapePanel
			locale={SPANISH}
			mode="flatten"
			area={AREA}
			elevation={14}
			step={2}
			refusal="Ya está todo a esa altura."
		/>,
	);
	expect(one("[data-shape-refusal]").textContent).toBe("Ya está todo a esa altura.");
	expect(one<HTMLButtonElement>("[data-shape-apply]").disabled).toBe(true);
	expect(one("[data-shape-apply]").textContent).toBe("Aplanar");
});

test("offers a slope or a retaining wall, and gives the wall's length and face", () => {
	result = render(
		<ShapePanel
			locale={SPANISH}
			mode="raise"
			edge="wall"
			area={AREA}
			elevation={14}
			step={2}
			summary={{ ...SUMMARY, slope: [], wall: { length: 56, face: 224 } }}
			price={146_000}
		/>,
	);
	expect(one('[data-shape-edge="wall"]').getAttribute("aria-pressed")).toBe("true");
	expect(one('[data-shape-edge="slope"]').getAttribute("aria-pressed")).toBe("false");
	expect(one("[data-shape-panel]").textContent).toMatch(/Cuesta \$\s400 por m² de cara\./);
	expect(one("[data-shape-wall]").textContent).toBe("Muro de contención56 m · 224 m² de cara");
	expect(one("[data-shape-figures]").textContent).not.toContain("Talud alrededor");
});

test("leaves the wall out while the edge slopes", () => {
	result = render(
		<ShapePanel
			locale={SPANISH}
			mode="raise"
			area={AREA}
			elevation={14}
			step={2}
			summary={SUMMARY}
		/>,
	);
	expect(one('[data-shape-edge="slope"]').getAttribute("aria-pressed")).toBe("true");
	expect(result.container.querySelector("[data-shape-wall]")).toBeNull();
});
