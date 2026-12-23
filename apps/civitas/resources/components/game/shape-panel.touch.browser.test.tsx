/**
 * The ground tool's panel on a touch phone: every mode and action is a thumb-sized target, and
 * the four modes fit across the panel at a phone's width without scrolling sideways.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { localeFor } from "./language";
import { ShapePanel } from "./shape-panel";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

test("gives each mode a 44px target, all four across a phone-wide panel", async () => {
	await page.viewport(375, 812);
	result = render(
		<div mix={css({ inlineSize: "343px", padding: "12px" })}>
			<ShapePanel
				locale={localeFor("es")}
				mode="level"
				area={{ x: 0, y: 0, width: 3, height: 3 }}
				elevation={10}
				step={2}
				price={1_000}
			/>
		</div>,
	);
	let panel = result.container.querySelector<HTMLElement>("[data-shape-panel]")!;
	let modes = [...panel.querySelectorAll<HTMLElement>("[data-shape-mode]")];
	expect(modes).toHaveLength(4);
	for (let mode of modes) {
		expect(mode.getBoundingClientRect().height, mode.textContent ?? "").toBeGreaterThanOrEqual(44);
	}
	let tops = new Set(modes.map((mode) => Math.round(mode.getBoundingClientRect().top)));
	expect(tops.size).toBe(1);
	expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth);
	for (let button of panel.querySelectorAll<HTMLElement>(
		"[data-shape-apply], [data-shape-cancel]",
	)) {
		expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
	}
	expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
});
