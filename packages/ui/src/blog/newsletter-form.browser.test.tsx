/**
 * Renders `NewsletterForm` in a real browser: it posts a required email field to its action,
 * sets the button beside the field when the form is wide, and drops it below, spanning the
 * form, when the form is narrow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { NewsletterForm } from "./newsletter-form.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** A form's copy and field, as its parts take them. */
interface Copy {
	label?: string;
	submit?: string;
	name?: string;
	placeholder?: string;
}

/** Mounts a form `width` pixels wide and returns it with its field and button. */
function mount(width: number, copy: Copy = {}) {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<NewsletterForm action="/subscribe">
			<NewsletterForm.Field>
				<NewsletterForm.Label>{copy.label ?? "Email address"}</NewsletterForm.Label>
				<NewsletterForm.Input name={copy.name} placeholder={copy.placeholder} />
			</NewsletterForm.Field>
			<NewsletterForm.Submit>{copy.submit ?? "Subscribe"}</NewsletterForm.Submit>
		</NewsletterForm>,
		{ container: host },
	);
	let form = host.querySelector("form")!;
	return {
		form,
		input: form.querySelector("input")!,
		button: form.querySelector("button")!,
	};
}

describe("NewsletterForm", () => {
	test("posts a required email field to its action", () => {
		let { form, input, button } = mount(600);
		expect(form.method).toBe("post");
		expect(form.getAttribute("action")).toBe("/subscribe");
		expect(input.type).toBe("email");
		expect(input.name).toBe("email");
		expect(input.required).toBe(true);
		expect(input.placeholder).toBe("you@example.com");
		expect(input.labels?.[0]?.textContent).toBe("Email address");
		expect(button.type).toBe("submit");
		expect(button.textContent).toBe("Subscribe");
	});

	test("takes its copy from its parts and its field name from the input", () => {
		let { input, button } = mount(600, {
			label: "Get the letter",
			submit: "Send it",
			placeholder: "name@site.com",
			name: "address",
		});
		expect(input.labels?.[0]?.textContent).toBe("Get the letter");
		expect(input.name).toBe("address");
		expect(input.placeholder).toBe("name@site.com");
		expect(button.textContent).toBe("Send it");
	});

	test("keeps the control an email field and the button a submit", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<NewsletterForm action="/subscribe">
				<NewsletterForm.Field data-slot="signup-field">
					<NewsletterForm.Label data-slot="signup-label">Email</NewsletterForm.Label>
					<NewsletterForm.Input aria-describedby="hint" />
				</NewsletterForm.Field>
				<NewsletterForm.Submit type="button">Join</NewsletterForm.Submit>
			</NewsletterForm>,
			{ container: host },
		);
		let form = host.querySelector("form")!;
		let input = form.querySelector("input")!;
		expect(input.type).toBe("email");
		expect(input.getAttribute("aria-describedby")).toBe("hint");
		expect(input.labels?.[0]?.getAttribute("data-slot")).toBe("signup-label");
		expect(form.querySelector("[data-slot=signup-field]")).not.toBeNull();
		expect(form.querySelector("button")!.type).toBe("submit");
	});

	test("sets the button beside the field on a wide form", () => {
		let { form, input, button } = mount(600);
		let field = input.getBoundingClientRect();
		let action = button.getBoundingClientRect();
		expect(action.left).toBeGreaterThanOrEqual(field.right);
		expect(Math.abs(action.bottom - field.bottom)).toBeLessThanOrEqual(1);
		expect(action.right).toBeCloseTo(form.getBoundingClientRect().right, 0);
	});

	test("drops the button below the field, spanning the form, on a narrow one", () => {
		let { form, input, button } = mount(320);
		let field = input.getBoundingClientRect();
		let action = button.getBoundingClientRect();
		let box = form.getBoundingClientRect();
		expect(action.top).toBeGreaterThanOrEqual(field.bottom);
		expect(action.width).toBeCloseTo(box.width, 0);
		expect(field.width).toBeCloseTo(box.width, 0);
	});
});
