/**
 * Opens `Drawer` in a real browser from the top and the bottom: it is as tall as its content,
 * flush with its edge, and stops at nine tenths of the screen, scrolling what is left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Drawer } from "./drawer.js";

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

/** Opens a drawer holding a box `height` pixels tall and returns its panel. */
function open(placement: Drawer.Placement, height: number): HTMLDialogElement {
	let host = mount(
		<Drawer id="filters" placement={placement} aria-label="Filters">
			<div style={{ blockSize: `${height}px`, flexShrink: "0" }} />
		</Drawer>,
	);
	let panel = host.querySelector("dialog")!;
	panel.showModal();
	for (let animation of document.getAnimations()) animation.finish();
	return panel;
}

for (let placement of ["top", "bottom"] as const) {
	describe(`Drawer from the ${placement}`, () => {
		test("is as tall as its content", () => {
			let panel = open(placement, 60).getBoundingClientRect();

			expect(panel.height).toBeGreaterThanOrEqual(60);
			expect(panel.height).toBeLessThan(120);
			expect(placement === "top" ? panel.top : window.innerHeight - panel.bottom).toBe(0);
			expect(panel.width).toBe(window.innerWidth);
		});

		test("stops at 90% of the screen and scrolls", () => {
			let panel = open(placement, 3000);

			expect(panel.getBoundingClientRect().height).toBeCloseTo(window.innerHeight * 0.9, 0);
			expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
		});
	});
}
