/**
 * The map's attention markers on a real canvas and the plain line beside one: each cause in its
 * own colour, the most serious first, and copy that reads right for one building or many.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { AttentionMarker } from "./attention";

import { CAUSE_COLORS, drawAttention } from "./attention";
import { AttentionTip } from "./attention-tip";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** A merged marker for a district with no road out and a few short of power. */
const MARKER: AttentionMarker = {
	x: 60,
	y: 40,
	radius: 8,
	causes: ["road", "power"],
	counts: { road: 812, power: 1 },
};

/** The colour at `x`,`y` of `canvas`, as `#rrggbb`. */
function colorAt(canvas: HTMLCanvasElement, x: number, y: number): string {
	let [r, g, b] = canvas.getContext("2d")!.getImageData(x, y, 1, 1).data;
	return `#${[r, g, b].map((channel) => channel!.toString(16).padStart(2, "0")).join("")}`;
}

describe("attention markers", () => {
	test("draw one disc per cause in its own colour, the most serious on top", () => {
		let canvas = document.createElement("canvas");
		canvas.width = 120;
		canvas.height = 80;
		drawAttention(canvas.getContext("2d")!, [MARKER]);
		expect(colorAt(canvas, 60 - 6, 40)).toBe(CAUSE_COLORS.road);
		expect(colorAt(canvas, 60 + 8 * 1.3 + 6, 40)).toBe(CAUSE_COLORS.power);
	});

	test.each([
		["en", "No road out to the region", "812 buildings", "Short of power"],
		["es", "Sin salida por calle a la región", "812 edificios", "Falta electricidad"],
	] as const)("say in plain words what is wrong, in %s", (language, road, count, power) => {
		result = render(
			<AttentionTip
				marker={MARKER}
				locale={localeFor(language)}
				viewport={{ width: 800, height: 600 }}
			/>,
		);
		let [first, second] = document.querySelectorAll("[data-attention-tip] li");
		expect(first!.textContent).toContain(road);
		expect(first!.textContent).toContain(count);
		expect(second!.textContent).toBe(power);
	});
});
