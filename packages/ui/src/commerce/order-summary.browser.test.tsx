/**
 * Holds the order summary to its contract in a real browser: on a phone it folds behind a
 * row showing the total, from 56rem it stays open with no fold row, and a summary that does
 * not fold is a plain labelled section.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterAll, afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { CartLine } from "./cart-line.js";
import { OrderSummary } from "./order-summary.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

afterAll(async () => {
	await page.viewport(1280, 900);
});

/** A summary of one line, folding on phones. */
function Summary() {
	return () => (
		<OrderSummary collapsible>
			<OrderSummary.Toggle>
				Show order summary<OrderSummary.Total>€52.95</OrderSummary.Total>
			</OrderSummary.Toggle>
			<OrderSummary.Heading>Order summary</OrderSummary.Heading>
			<OrderSummary.Lines>
				<ul>
					<CartLine>
						<CartLine.Name>Tidepool print</CartLine.Name>
						<CartLine.Price>€48.00</CartLine.Price>
					</CartLine>
				</ul>
			</OrderSummary.Lines>
			<OrderSummary.Breakdown>
				<p>Total €52.95</p>
			</OrderSummary.Breakdown>
		</OrderSummary>
	);
}

/** Whether an element is rendered, which content a closed disclosure hides is not. */
function shown(element: Element): boolean {
	return element.checkVisibility({ contentVisibilityAuto: true });
}

describe("OrderSummary", () => {
	test("folds behind a row with the total on a phone and unfolds on a press", async () => {
		await page.viewport(375, 800);
		mounted = render(<Summary />);
		let details = mounted.container.querySelector("details")!;
		let toggle = details.querySelector<HTMLElement>("summary")!;
		let body = details.querySelector('[data-slot="order-summary-lines"]')!;
		expect(toggle.textContent).toBe("Show order summary€52.95");
		expect(shown(toggle)).toBe(true);
		expect(shown(body)).toBe(false);
		await userEvent.click(toggle);
		expect(details.open).toBe(true);
		expect(shown(body)).toBe(true);
	});

	test("stays open with no fold row from 56rem", async () => {
		await page.viewport(1200, 800);
		mounted = render(<Summary />);
		let details = mounted.container.querySelector("details")!;
		expect(details.open).toBe(false);
		expect(shown(details.querySelector("summary")!)).toBe(false);
		expect(shown(details.querySelector('[data-slot="order-summary-lines"]')!)).toBe(true);
	});

	test("renders a plain section named by its heading when it does not fold", async () => {
		mounted = render(
			<OrderSummary>
				<OrderSummary.Heading>Order summary</OrderSummary.Heading>
				<OrderSummary.Breakdown>Total €0</OrderSummary.Breakdown>
			</OrderSummary>,
		);
		let section = mounted.container.querySelector("section")!;
		let heading = document.getElementById(section.getAttribute("aria-labelledby")!)!;
		expect(heading.textContent).toBe("Order summary");
		expect(section.querySelector("summary")).toBeNull();
	});

	test("puts the chevron between the toggle's words and the total, and spaces body parts a rem apart", async () => {
		await page.viewport(375, 800);
		mounted = render(<Summary />);
		let toggle = mounted.container.querySelector("summary")!;
		let chevron = toggle.querySelector("svg")!;
		let total = toggle.querySelector('[data-slot="order-summary-total"]')!;
		expect(chevron.getBoundingClientRect().right).toBeLessThanOrEqual(
			total.getBoundingClientRect().left,
		);
		await userEvent.click(toggle);
		let lines = mounted.container.querySelector<HTMLElement>('[data-slot="order-summary-lines"]')!;
		expect(getComputedStyle(lines).marginTop).toBe("16px");
		let heading = mounted.container.querySelector<HTMLElement>(
			'[data-slot="order-summary-heading"]',
		)!;
		expect(getComputedStyle(heading).marginTop).toBe("0px");
	});
});
