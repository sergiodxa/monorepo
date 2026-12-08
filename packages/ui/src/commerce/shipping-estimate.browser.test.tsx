/**
 * Holds the shipping estimate to its contract in a real browser: a GET form keeping its
 * hidden fields and the postcode, an error describing the field, and options with their
 * prices lined up at the end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ShippingEstimate } from "./shipping-estimate.js";

import "../reset.css";
import "../theme.css";

/** The heading and form every estimate here carries, reading back `value`. */
function Form(handle: Handle<{ value: string; error?: string }>) {
	return () => (
		<>
			<ShippingEstimate.Heading>Estimate shipping</ShippingEstimate.Heading>
			<ShippingEstimate.Form action="/cart" fields={{ country: "GB" }}>
				<ShippingEstimate.Label>Postcode</ShippingEstimate.Label>
				<ShippingEstimate.Input value={handle.props.value} />
				<ShippingEstimate.Submit>Estimate</ShippingEstimate.Submit>
				{handle.props.error === undefined ? null : (
					<ShippingEstimate.Error>{handle.props.error}</ShippingEstimate.Error>
				)}
			</ShippingEstimate.Form>
		</>
	);
}

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

describe("ShippingEstimate", () => {
	test("reads back the postcode through a GET form and lists each option", () => {
		mounted = render(
			<div style={{ inlineSize: "24rem" }}>
				<ShippingEstimate>
					<Form value="SW1A 1AA" />
					<ShippingEstimate.Options>
						<ShippingEstimate.Option data-option="std">
							<ShippingEstimate.Method>Standard</ShippingEstimate.Method>
							<ShippingEstimate.Arrives>Arrives Tue 24 Nov</ShippingEstimate.Arrives>
							<ShippingEstimate.Price>£4.95</ShippingEstimate.Price>
						</ShippingEstimate.Option>
						<ShippingEstimate.Option data-option="exp">
							<ShippingEstimate.Price>£12.00</ShippingEstimate.Price>
							<ShippingEstimate.Method>Express courier</ShippingEstimate.Method>
							<ShippingEstimate.Arrives>Arrives tomorrow</ShippingEstimate.Arrives>
						</ShippingEstimate.Option>
					</ShippingEstimate.Options>
				</ShippingEstimate>
			</div>,
		);
		let group = mounted.container.querySelector<HTMLElement>('[role="group"]')!;
		expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe(
			"Estimate shipping",
		);
		let form = group.querySelector("form")!;
		expect(form.method).toBe("get");
		let data = new FormData(form);
		expect(data.get("country")).toBe("GB");
		expect(data.get("postcode")).toBe("SW1A 1AA");
		let rows = [...group.querySelectorAll<HTMLElement>("li[data-option]")];
		expect(rows.map((row) => row.textContent)).toEqual([
			"StandardArrives Tue 24 Nov£4.95",
			"£12.00Express courierArrives tomorrow",
		]);
		let prices = rows.map(
			(row) =>
				row.querySelector('[data-slot="shipping-estimate-price"]')!.getBoundingClientRect().right,
		);
		expect(Math.round(prices[0]!)).toBe(Math.round(prices[1]!));
		expect(Math.round(prices[0]!)).toBe(Math.round(rows[0]!.getBoundingClientRect().right));
		let express = rows[1]!;
		let method = express
			.querySelector('[data-slot="shipping-estimate-method"]')!
			.getBoundingClientRect();
		let price = express
			.querySelector('[data-slot="shipping-estimate-price"]')!
			.getBoundingClientRect();
		expect(Math.abs(method.top - price.top)).toBeLessThan(4);
	});

	test("describes the field by the error and lists no options", () => {
		mounted = render(
			<ShippingEstimate invalid>
				<Form value="ZZZ" error="We can't find that postcode." />
			</ShippingEstimate>,
		);
		let field = mounted.container.querySelector<HTMLInputElement>('input[name="postcode"]')!;
		expect(field.getAttribute("aria-invalid")).toBe("true");
		expect(document.getElementById(field.getAttribute("aria-describedby")!)!.textContent).toBe(
			"We can't find that postcode.",
		);
		expect(mounted.container.querySelector("ul")).toBeNull();
	});

	test("draws a part alone with the default ids", () => {
		mounted = render(<ShippingEstimate.Heading>Shipping</ShippingEstimate.Heading>);
		expect(mounted.container.querySelector("#shipping-estimate-heading")).not.toBeNull();
	});
});
