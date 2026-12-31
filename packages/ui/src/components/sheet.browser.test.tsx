/**
 * Opens `Sheet` in a real browser with little inside and checks it covers its whole edge of the
 * screen, from either side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, expect, test } from "vitest";

import { Sheet } from "./sheet.js";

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

for (let side of ["left", "right"] as const) {
	test(`fills the ${side} edge from top to bottom with little inside`, () => {
		let host = mount(
			<Sheet id="filters" side={side} aria-label="Filters">
				Short
			</Sheet>,
		);
		host.querySelector("dialog")!.showModal();
		for (let animation of document.getAnimations()) animation.finish();
		let panel = host.querySelector("dialog")!.getBoundingClientRect();

		expect(panel.top).toBe(0);
		expect(panel.height).toBe(window.innerHeight);
		expect(side === "left" ? panel.left : window.innerWidth - panel.right).toBe(0);
	});
}
