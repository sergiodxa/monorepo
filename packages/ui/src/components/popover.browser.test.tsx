/**
 * Opens `Popover` in a real browser with an `OverlayArrow` inside: the arrow stands outside the
 * surface toward its trigger, follows it when it flips, and long content still scrolls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { OverlayArrow } from "./overlay-arrow.js";
import { Popover } from "./popover.js";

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

/** Opens a popover above a button `top` pixels down the page, with a glyph of `size` pixels. */
function open(options: { top: number; size?: number; maxHeight?: string }) {
	let { top, size = 12, maxHeight } = options;
	let host = mount(
		<div style={{ paddingBlockStart: `${top}px`, paddingInlineStart: "150px" }}>
			<button type="button" popovertarget="note">
				Why
			</button>
			<Popover id="note" placement="top" style={{ maxBlockSize: maxHeight }}>
				<OverlayArrow placement="top">
					<svg width={size} height={size} viewBox="0 0 12 12">
						<path d="M0 0 L6 6 L12 0" />
					</svg>
				</OverlayArrow>
				<div data-content="">
					<div style={{ blockSize: "120px", inlineSize: "160px" }}>Retention</div>
				</div>
			</Popover>
		</div>,
	);
	host.querySelector("button")!.click();
	let popover = host.querySelector<HTMLElement>("#note")!;
	return {
		popover,
		trigger: host.querySelector("button")!.getBoundingClientRect(),
		surface: popover.getBoundingClientRect(),
		glyph: popover.querySelector("svg")!.getBoundingClientRect(),
		content: popover.querySelector("[data-content]")!,
	};
}

describe("Popover with an OverlayArrow", () => {
	test("draws the whole glyph outside the surface, centered on it", () => {
		for (let size of [8, 12]) {
			let { popover, surface, glyph } = open({ top: 200, size });

			expect(getComputedStyle(popover).overflow).toBe("visible");
			expect(glyph.top, `${size}px`).toBeCloseTo(surface.bottom - 1, 0);
			expect(glyph.height).toBe(size);
			expect(glyph.left + glyph.width / 2).toBeCloseTo(surface.left + surface.width / 2, 0);
			document.body.replaceChildren();
		}
	});

	test("moves the arrow to the trigger's side when the popover flips", async () => {
		let { popover, trigger } = open({ top: 0 });
		await new Promise((resolve) => requestAnimationFrame(resolve));
		let surface = popover.getBoundingClientRect();
		let glyph = popover.querySelector("svg")!.getBoundingClientRect();

		expect(surface.top).toBeGreaterThan(trigger.bottom);
		expect(glyph.bottom).toBeCloseTo(surface.top + 1, 0);
	});

	test("scrolls content longer than the popover's own limit", () => {
		let { surface, content } = open({ top: 200, maxHeight: "80px" });

		expect(surface.height).toBe(80);
		expect(content.getBoundingClientRect().bottom).toBeLessThanOrEqual(surface.bottom);
		expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
		expect(getComputedStyle(content).overflowY).toBe("auto");
	});

	test("scrolls in its own box without an arrow", () => {
		let host = mount(<Popover id="plain">Text</Popover>);

		expect(getComputedStyle(host.querySelector("#plain")!).overflow).toBe("auto");
	});
});
