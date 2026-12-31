/**
 * Opens `Tooltip` in a real browser and checks its default arrow is drawn: the glyph stands
 * outside the bubble, which leaves it unclipped, and text with inline markup stays on one line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, expect, test } from "vitest";

import { Tooltip } from "./tooltip.js";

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

test("draws its arrow outside the bubble", () => {
	let host = mount(
		<div style={{ paddingBlockStart: "120px", paddingInlineStart: "150px" }}>
			<button type="button" popovertarget="tip">
				Save
			</button>
			<Tooltip id="tip">
				Save <kbd>S</kbd>
			</Tooltip>
		</div>,
	);
	host.querySelector("button")!.click();
	for (let animation of document.getAnimations()) animation.finish();
	let tooltip = host.querySelector<HTMLElement>("#tip")!;
	let bubble = tooltip.getBoundingClientRect();
	let glyph = tooltip.querySelector("svg")!.getBoundingClientRect();

	expect(getComputedStyle(tooltip).overflow).toBe("visible");
	expect(getComputedStyle(tooltip).display).toBe("block");
	expect(glyph.top).toBeCloseTo(bubble.bottom - 1, 0);
});
