/**
 * Renders `GrowthStage` in a real browser: each stage draws its own decorative glyph before
 * its name, a chip sits on a pill, and the glyph alone becomes an image named by `aria-label`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { GrowthStage } from "./growth-stage.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts one stage and returns its root. */
function mount(props: GrowthStage.Props): HTMLElement {
	let host = document.createElement("div");
	host.style.setProperty("--ui-success-bg-solid", "rgb(20, 140, 70)");
	host.style.setProperty("--ui-warning-bg-solid", "rgb(220, 150, 20)");
	document.body.appendChild(host);
	render(<GrowthStage {...props} />, { container: host });
	return host.querySelector<HTMLElement>("[data-slot=growth-stage]")!;
}

/** The fill of the glyph's filled shape. */
function accent(root: HTMLElement): string {
	return getComputedStyle(root.querySelector("[data-fill]")!).fill;
}

describe("GrowthStage", () => {
	test("draws a decorative glyph before the stage's name", () => {
		let root = mount({ stage: "budding", children: "Budding" });
		let glyph = root.querySelector("svg")!;
		expect(glyph.getAttribute("aria-hidden")).toBe("true");
		expect(root.firstElementChild).toBe(glyph);
		expect(root.textContent).toBe("Budding");
		expect(root.getAttribute("role")).toBeNull();
	});

	test("draws a different shape for each stage", () => {
		let shapes = (["seedling", "budding", "evergreen"] as const).map((stage) => {
			let markup = mount({ stage, children: stage }).querySelector("svg")!.innerHTML;
			document.body.replaceChildren();
			return markup;
		});
		expect(new Set(shapes).size).toBe(3);
	});

	test("colours a budding glyph amber and an evergreen one green", () => {
		expect(accent(mount({ stage: "budding", children: "Budding" }))).toBe("rgb(220, 150, 20)");
		document.body.replaceChildren();
		expect(accent(mount({ stage: "evergreen", children: "Evergreen" }))).toBe("rgb(20, 140, 70)");
		document.body.replaceChildren();
		let restyled = mount({
			stage: "evergreen",
			children: "Evergreen",
			style: { "--ui-growth-stage-accent": "rgb(1, 2, 3)" },
		});
		expect(accent(restyled)).toBe("rgb(1, 2, 3)");
	});

	test("sets a chip on a rounded pill and a plain stage inline", () => {
		let chip = mount({ stage: "seedling", children: "Seedling" });
		expect(parseFloat(getComputedStyle(chip).borderTopLeftRadius)).toBeGreaterThan(8);
		expect(parseFloat(getComputedStyle(chip).paddingInlineEnd)).toBeGreaterThan(0);
		document.body.replaceChildren();
		let plain = mount({ stage: "seedling", variant: "plain", children: "Seedling" });
		expect(getComputedStyle(plain).paddingInlineEnd).toBe("0px");
		expect(getComputedStyle(plain).borderTopWidth).toBe("0px");
	});

	test("sets every stage's chip at the same size, whatever order they render in", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<p>
				<GrowthStage stage="seedling">Seedling</GrowthStage>
				<GrowthStage stage="budding">Budding</GrowthStage>
				<GrowthStage stage="evergreen">Evergreen</GrowthStage>
			</p>,
			{ container: host },
		);
		let sizes = [...host.querySelectorAll<HTMLElement>("[data-slot=growth-stage]")].map(
			(chip) => getComputedStyle(chip).fontSize,
		);
		expect(new Set(sizes).size).toBe(1);
	});

	test("stands the glyph alone as an image named by aria-label", () => {
		let root = mount({ stage: "seedling", variant: "plain", "aria-label": "Seedling" });
		expect(root.getAttribute("role")).toBe("img");
		expect(root.getAttribute("aria-label")).toBe("Seedling");
		expect(root.textContent).toBe("");
	});
});
