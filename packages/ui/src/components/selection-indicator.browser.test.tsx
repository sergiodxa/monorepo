/**
 * Renders `SelectionIndicator` in a real browser beside a label and checks its icon fits the
 * indicator, so the two share one center line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { CheckIcon } from "@sdxc/icons";
import { afterEach, expect, test } from "vitest";

import { SelectionIndicator } from "./selection-indicator.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: RemixNode, width = 400): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

test("keeps an icon inside the indicator, level with the row", () => {
	let host = mount(
		<div data-row="" style={{ display: "flex", alignItems: "center" }}>
			<SelectionIndicator aria-selected="true">
				<CheckIcon />
			</SelectionIndicator>
			Most recent
		</div>,
	);
	let row = host.querySelector("[data-row]")!.getBoundingClientRect();
	let icon = host.querySelector("svg")!.getBoundingClientRect();

	expect(icon.width).toBe(16);
	expect(icon.height).toBe(16);
	expect(icon.top + icon.height / 2).toBeCloseTo(row.top + row.height / 2, 0);
});
