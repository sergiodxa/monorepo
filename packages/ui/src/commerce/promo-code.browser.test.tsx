/**
 * Holds the promo code box to its contract in a real browser: it starts folded, opens on a
 * refused code with the field described by the error, posts its hidden fields, and lists
 * applied codes each with its own remove form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { PromoCode } from "./promo-code.js";

import "../reset.css";
import "../theme.css";

/** A box whose disclosure opens for a typed or refused code, as a page would write it. */
function Box(handle: Handle<{ value?: string; error?: string; fields?: Record<string, string> }>) {
	return () => {
		let { error, fields, value } = handle.props;
		return (
			<PromoCode invalid={error !== undefined}>
				<PromoCode.Details open={error !== undefined || (value ?? "") !== ""}>
					<PromoCode.Toggle>Have a promo code?</PromoCode.Toggle>
					<PromoCode.Form action="/cart/promo" fields={fields}>
						<PromoCode.Label>Promo code</PromoCode.Label>
						<PromoCode.Input value={value ?? ""} />
						<PromoCode.Apply>Apply</PromoCode.Apply>
						{error === undefined ? null : <PromoCode.Error>{error}</PromoCode.Error>}
					</PromoCode.Form>
				</PromoCode.Details>
			</PromoCode>
		);
	};
}

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

describe("PromoCode", () => {
	test("starts folded with a POST form carrying the hidden fields", () => {
		mounted = render(<Box fields={{ back: "/cart" }} />);
		let details = mounted.container.querySelector("details")!;
		expect(details.open).toBe(false);
		expect(details.querySelector("summary")!.textContent).toBe("Have a promo code?");
		let form = details.querySelector("form")!;
		expect(form.method).toBe("post");
		expect(form.getAttribute("action")).toBe("/cart/promo");
		expect(new FormData(form).get("back")).toBe("/cart");
		let field = form.querySelector<HTMLInputElement>('input[name="code"]')!;
		expect(field.labels![0]!.textContent).toBe("Promo code");
		expect(field.hasAttribute("aria-invalid")).toBe(false);
	});

	test("opens on a refused code, keeping it and describing the field by the error", () => {
		mounted = render(<Box value="NOPE" error="That code has expired." />);
		let details = mounted.container.querySelector("details")!;
		expect(details.open).toBe(true);
		let field = details.querySelector<HTMLInputElement>('input[name="code"]')!;
		expect(field.value).toBe("NOPE");
		expect(field.getAttribute("aria-invalid")).toBe("true");
		let error = document.getElementById(field.getAttribute("aria-describedby")!)!;
		expect(error.textContent).toBe("That code has expired.");
	});

	test("lists each applied code with a remove button posting its own form", () => {
		mounted = render(
			<PromoCode>
				<PromoCode.Applied>
					<PromoCode.Code
						code="WALLS10"
						action="/cart/promo/remove"
						fields={{ code: "WALLS10" }}
						removeLabel="Remove"
					>
						10% off prints
					</PromoCode.Code>
				</PromoCode.Applied>
				<Box />
			</PromoCode>,
		);
		let chip = mounted.container.querySelector<HTMLElement>('[data-code="WALLS10"]')!;
		expect(chip.textContent).toBe("WALLS10 10% off prints");
		let button = chip.querySelector("button")!;
		expect(button.getAttribute("aria-label")).toBe("Remove WALLS10");
		expect(button.form!.getAttribute("action")).toBe("/cart/promo/remove");
		expect(new FormData(button.form!).get("code")).toBe("WALLS10");
		expect(mounted.container.querySelector("details")!.open).toBe(false);
	});

	test("sets the label across the form, the field beside Apply and the error under both", () => {
		mounted = render(<Box value="NOPE" error="Expired." />);
		let form = mounted.container.querySelector("form")!;
		let label = form.querySelector("label")!.getBoundingClientRect();
		let field = form.querySelector("input[name=code]")!.getBoundingClientRect();
		let apply = form.querySelector("button")!.getBoundingClientRect();
		let error = form.querySelector('[data-slot="promo-code-error"]')!.getBoundingClientRect();
		expect(label.bottom).toBeLessThanOrEqual(field.top);
		expect(apply.left).toBeGreaterThan(field.right);
		expect(error.top).toBeGreaterThanOrEqual(field.bottom);
	});

	test("draws a part alone with the default ids", () => {
		mounted = render(<PromoCode.Error>Expired.</PromoCode.Error>);
		expect(mounted.container.querySelector("#promo-code-error")!.textContent).toBe("Expired.");
	});
});
