/**
 * Measures a toolbar in a real browser: on a phone its toggles keep their size and wrap onto a
 * second line, and a Select in it is as wide as its options at any width.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Select } from "../components/select.js";
import { ToggleButton } from "../components/toggle-button.js";

import { Toolbar } from "./toolbar.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a Select and eight icon toggles in a host `width` pixels wide and returns the toolbar. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<Toolbar aria-label="Formatting">
			<Select aria-label="Block type">
				<Select.Option value="p">Paragraph</Select.Option>
			</Select>
			{Array.from({ length: 8 }, (_, index) => (
				<ToggleButton key={index} aria-pressed="false" aria-label={`Toggle ${index}`} size="sm">
					<svg width="16" height="16" />
				</ToggleButton>
			))}
		</Toolbar>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[role=toolbar]")!;
}

describe("Toolbar", () => {
	test("keeps its toggles square and wraps them inside a narrow column", () => {
		let toolbar = mount(342);
		let toggles = [...toolbar.querySelectorAll("button")].map((toggle) =>
			toggle.getBoundingClientRect(),
		);
		expect(new Set(toggles.map((box) => box.width))).toEqual(new Set([32]));
		expect(new Set(toggles.map((box) => box.top)).size).toBe(2);
		expect(toolbar.scrollWidth).toBeLessThanOrEqual(toolbar.clientWidth);
	});

	test("keeps a Select as wide as its options, leaving the rest of the row free", () => {
		let wide = mount(1000).querySelector("select")!.getBoundingClientRect().width;
		mounted?.cleanup();
		document.body.replaceChildren();
		let narrow = mount(342).querySelector("select")!.getBoundingClientRect().width;
		expect(wide).toBeLessThan(200);
		expect(narrow).toBe(wide);
	});
});
