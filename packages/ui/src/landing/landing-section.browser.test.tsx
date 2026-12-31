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

test("keeps a whole gutter between an inset panel's edge and its text on a phone", () => {
	let { container, cleanup } = render(
		<div style={{ inlineSize: "390px" }}>
			<LandingSection inset tone="tinted">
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
