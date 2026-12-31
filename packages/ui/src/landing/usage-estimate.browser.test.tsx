/**
 * Lays out {@link UsageEstimate} in a real browser: a GET form that needs no script, a bill
 * whose amounts share one right edge with the total, the two side by side on a wide card
 * and stacked on a phone with nothing overflowing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { UsageEstimate } from "./usage-estimate.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.innerHTML = "";
});

/** Mounts a calculator in a column `width` pixels wide and returns its host. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.inlineSize = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<UsageEstimate>
			<UsageEstimate.Form action="#pricing">
				<label>
					Hours a month <input type="number" name="hours" defaultValue="40" />
				</label>
				<UsageEstimate.Submit>Estimate</UsageEstimate.Submit>
			</UsageEstimate.Form>
			<UsageEstimate.Sheet>
				<UsageEstimate.Bill>
					<UsageEstimate.Table aria-label="Estimated monthly bill">
						<UsageEstimate.Lines>
							<UsageEstimate.Line>
								<UsageEstimate.Label>
									Free hours<UsageEstimate.Detail>5 h × $0.00</UsageEstimate.Detail>
								</UsageEstimate.Label>
								<UsageEstimate.Amount>$0.00</UsageEstimate.Amount>
							</UsageEstimate.Line>
							<UsageEstimate.Line>
								<UsageEstimate.Label>
									Recorded hours<UsageEstimate.Detail>35 h × $0.36</UsageEstimate.Detail>
								</UsageEstimate.Label>
								<UsageEstimate.Amount>$12.60</UsageEstimate.Amount>
							</UsageEstimate.Line>
						</UsageEstimate.Lines>
						<UsageEstimate.Total>
							<UsageEstimate.Label>Per month</UsageEstimate.Label>
							<UsageEstimate.Amount>$12.60</UsageEstimate.Amount>
						</UsageEstimate.Total>
					</UsageEstimate.Table>
					<UsageEstimate.Footnote>
						Everyone in the workspace reads the notes free.
					</UsageEstimate.Footnote>
				</UsageEstimate.Bill>
			</UsageEstimate.Sheet>
		</UsageEstimate>,
		{ container: host },
	);
	return host;
}

describe("UsageEstimate", () => {
	test("submits its fields by GET to the action", () => {
		let form = mount(800).querySelector("form")!;
		expect(form.method).toBe("get");
		expect(form.getAttribute("action")).toBe("#pricing");
		expect(form.querySelector('button[type="submit"]')?.textContent).toBe("Estimate");
	});

	test("names the bill and ends every amount on the total's edge", () => {
		let host = mount(800);
		let table = host.querySelector("table")!;
		expect(table.getAttribute("aria-label")).toBe("Estimated monthly bill");
		let edges = [...table.querySelectorAll("td")].map((td) =>
			Math.round(td.getBoundingClientRect().right),
		);
		expect(new Set(edges).size).toBe(1);
	});

	test("sets the form beside the bill on a wide card and above it on a phone", () => {
		let wide = mount(800);
		let [form, bill] = [wide.querySelector("form")!, wide.querySelector("table")!];
		expect(bill.getBoundingClientRect().left).toBeGreaterThan(
			form.getBoundingClientRect().right - 1,
		);
		mounted?.cleanup();
		document.body.innerHTML = "";

		let narrow = mount(320);
		form = narrow.querySelector("form")!;
		bill = narrow.querySelector("table")!;
		expect(bill.getBoundingClientRect().top).toBeGreaterThan(
			form.getBoundingClientRect().bottom - 1,
		);
		expect(narrow.scrollWidth).toBeLessThanOrEqual(320);
	});

	test("sets the total larger than a line, as a polite live region", () => {
		let host = mount(800);
		let line = getComputedStyle(host.querySelector("tbody td")!);
		let total = getComputedStyle(host.querySelector("tfoot td")!);
		expect(parseFloat(total.fontSize)).toBeGreaterThan(parseFloat(line.fontSize));
		expect(host.querySelector("tfoot")!.getAttribute("aria-live")).toBe("polite");
	});

	test("rounds the sheet's corners where it meets the card's", () => {
		let corners = (host: HTMLElement) => {
			let style = getComputedStyle(
				host.querySelector<HTMLElement>('[data-slot="usage-estimate-sheet"]')!,
			);
			return [
				style.borderStartStartRadius,
				style.borderStartEndRadius,
				style.borderEndEndRadius,
				style.borderEndStartRadius,
			];
		};
		let wide = mount(800);
		let radius = getComputedStyle(
			wide.querySelector<HTMLElement>('[data-slot="usage-estimate"]')!,
		).borderStartStartRadius;
		expect(parseFloat(radius)).toBeGreaterThan(0);
		expect(corners(wide)).toEqual(["0px", radius, radius, "0px"]);
		mounted?.cleanup();
		document.body.innerHTML = "";

		expect(corners(mount(320))).toEqual(["0px", "0px", radius, radius]);
	});
});
