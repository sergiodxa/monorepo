/**
 * Renders `PriceBreakdown` in a real browser: named amounts are outputs a form finds by
 * name, a discount is signed and set apart in colour, amounts line up at the end, and the
 * receipt fits a 320px column without overflowing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { PriceBreakdown } from "./price-breakdown.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a cabin stay's receipt inside a form `width` pixels wide and returns the form. */
function mount(width: number): HTMLFormElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<form>
			<PriceBreakdown>
				<PriceBreakdown.Lines>
					<PriceBreakdown.Line amount="$728.00" name="nights" line="nights">
						4 nights<PriceBreakdown.Detail>$182 × 4 nights</PriceBreakdown.Detail>
					</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$45.00" line="cleaning">
						Cleaning fee
					</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$72.80" tone="discount" line="discount">
						Weekly stay discount
					</PriceBreakdown.Line>
					<PriceBreakdown.Total amount="$700.20" name="total">
						Total (USD)
					</PriceBreakdown.Total>
				</PriceBreakdown.Lines>
				<PriceBreakdown.Note>You won't be charged yet</PriceBreakdown.Note>
			</PriceBreakdown>
		</form>,
		{ container: host },
	);
	return host.querySelector("form")!;
}

describe("PriceBreakdown", () => {
	test("pairs each label with its amount in a description list", () => {
		let form = mount(400);
		let terms = [...form.querySelectorAll("dl > div > dt")].map(
			(term) => term.firstChild?.textContent,
		);
		let amounts = [...form.querySelectorAll("dl > div > dd")].map((amount) => amount.textContent);
		expect(terms).toEqual(["4 nights", "Cleaning fee", "Weekly stay discount", "Total (USD)"]);
		expect(amounts).toEqual(["$728.00", "$45.00", "−$72.80", "$700.20"]);
		expect(form.querySelector("[data-slot=price-breakdown-note]")?.closest("dl")).toBeNull();
	});

	test("puts named amounts in outputs a script can update by name", () => {
		let form = mount(400);
		let total = form.elements.namedItem("total");
		expect(total).toBeInstanceOf(HTMLOutputElement);
		(total as HTMLOutputElement).value = "$655.20";
		expect(form.querySelector("[data-slot=price-breakdown-total] dd")?.textContent).toBe("$655.20");
		expect(form.elements.namedItem("nights")).toBeInstanceOf(HTMLOutputElement);
		expect(form.querySelector("[data-line=cleaning] output")).toBeNull();
	});

	test("signs a discount once and sets it apart in the success tone", () => {
		let form = mount(400);
		let root = document.documentElement.style;
		root.setProperty("--ui-color-success-600", "rgb(0, 128, 0)");
		root.setProperty("--ui-color-neutral-900", "rgb(20, 20, 20)");
		let discount = form.querySelector<HTMLElement>("[data-line=discount]")!;
		let plain = form.querySelector<HTMLElement>("[data-line=cleaning]")!;
		expect(discount.dataset.tone).toBe("discount");
		expect(getComputedStyle(discount).color).toBe("rgb(0, 128, 0)");
		expect(getComputedStyle(plain).color).toBe("rgb(20, 20, 20)");
		root.removeProperty("--ui-color-success-600");
		root.removeProperty("--ui-color-neutral-900");
	});

	test("aligns amounts at the end in tabular figures, bold for the total", () => {
		let form = mount(400);
		let amounts = [...form.querySelectorAll("dl > div > dd")];
		let ends = new Set(amounts.map((amount) => Math.round(amount.getBoundingClientRect().right)));
		expect(ends.size).toBe(1);
		expect(getComputedStyle(amounts[0]!).fontVariantNumeric).toContain("tabular-nums");
		let total = form.querySelector("[data-slot=price-breakdown-total]")!;
		expect(Number(getComputedStyle(total).fontWeight)).toBeGreaterThanOrEqual(600);
		expect(getComputedStyle(total).borderTopWidth).toBe("1px");
	});

	test("draws a line, its detail and a note on their own with the default tone", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<div>
				<dl>
					<PriceBreakdown.Line amount="$10.00">
						Fee<PriceBreakdown.Detail>1 × $10</PriceBreakdown.Detail>
					</PriceBreakdown.Line>
				</dl>
				<PriceBreakdown.Note>Note</PriceBreakdown.Note>
			</div>,
			{ container: host },
		);
		let line = host.querySelector<HTMLElement>("[data-slot=price-breakdown-line]")!;
		expect(line.dataset.tone).toBeUndefined();
		expect(line.querySelector("dd")?.textContent).toBe("$10.00");
		let detail = host.querySelector<HTMLElement>("[data-slot=price-breakdown-detail]")!;
		expect(detail.closest("dt")).not.toBeNull();
		expect(getComputedStyle(detail).display).toBe("block");
		expect(host.querySelector("[data-slot=price-breakdown-note]")?.textContent).toBe("Note");
	});

	test("leaves no gap or element for a note it is not given", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<PriceBreakdown>
				<PriceBreakdown.Lines>
					<PriceBreakdown.Total amount="$1.00">Total</PriceBreakdown.Total>
				</PriceBreakdown.Lines>
			</PriceBreakdown>,
			{ container: host },
		);
		let receipt = host.querySelector<HTMLElement>("[data-slot=price-breakdown]")!;
		expect(receipt.children).toHaveLength(1);
		expect(receipt.getBoundingClientRect().height).toBe(
			receipt.querySelector("dl")!.getBoundingClientRect().height,
		);
	});

	test("fits a 320px column without overflowing", () => {
		let form = mount(320);
		let receipt = form.querySelector<HTMLElement>("[data-slot=price-breakdown]")!;
		expect(receipt.scrollWidth).toBeLessThanOrEqual(320);
		for (let line of receipt.querySelectorAll("dl > div")) {
			expect(line.getBoundingClientRect().right).toBeLessThanOrEqual(
				receipt.getBoundingClientRect().right + 0.5,
			);
		}
	});
});
