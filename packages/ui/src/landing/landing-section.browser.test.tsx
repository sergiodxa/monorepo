/**
 * Lays an inset {@link LandingSection} out in a real browser, where its text keeps clear of the
 * panel's rounded corners on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { expect, onTestFinished, test } from "vitest";

import { LandingSection } from "./landing-section.js";

import "../reset.css";
import "../theme.css";

/** Luminance of a computed color, from 0 to 1. */
function luminance(color: string): number {
	let canvas = new OffscreenCanvas(1, 1).getContext("2d")!;
	canvas.fillStyle = color;
	canvas.fillRect(0, 0, 1, 1);
	let [red, green, blue] = [...canvas.getImageData(0, 0, 1, 1).data]
		.map((channel) => channel / 255)
		.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
	return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

test("keeps brand text readable on an inverse band in light", () => {
	let { container, cleanup } = render(
		<div
			class="light"
			style={{
				"--ui-color-neutral-900": "#18181b",
				"--ui-color-brand-400": "#60a5fa",
				"--ui-color-brand-600": "#2563eb",
			}}
		>
			<LandingSection tone="inverse">
				<a href="/help" style={{ color: "var(--ui-brand-fg)" }}>
					Help
				</a>
			</LandingSection>
		</div>,
	);
	onTestFinished(cleanup);

	let text = luminance(getComputedStyle(container.querySelector("a")!).color);
	expect((text + 0.05) / (luminance("#18181b") + 0.05)).toBeGreaterThan(4.5);
});

test("keeps a whole gutter between an inset panel's edge and its centered text on a phone", () => {
	let { container, cleanup } = render(
		<div style={{ inlineSize: "390px" }}>
			<LandingSection inset align="center" tone="tinted">
				<p>Text long enough to fill the width of a phone's panel and wrap onto a second line.</p>
			</LandingSection>
		</div>,
	);
	onTestFinished(cleanup);

	let panel = container.querySelector("[data-inset]")!.getBoundingClientRect();
	let copy = container.querySelector("p")!.getBoundingClientRect();
	expect(copy.left - panel.left).toBeGreaterThanOrEqual(16);
	expect(panel.right - copy.right).toBeGreaterThanOrEqual(16);
});
