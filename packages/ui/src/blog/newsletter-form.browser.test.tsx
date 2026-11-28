/**
 * Renders `NewsletterForm` in a real browser: it posts a required email field to its action,
 * sets the button beside the field when the form is wide, and drops it below, spanning the
 * form, when the form is narrow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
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

/** Mounts a form `width` pixels wide and returns it with its field and button. */
function mount(width: number, props: Partial<NewsletterForm.Props> = {}) {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(<NewsletterForm action="/subscribe" {...props} />, { container: host });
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

	test("takes its copy and field name from props", () => {
		let { input, button } = mount(600, {
			label: "Get the letter",
			submitLabel: "Send it",
			placeholder: "name@site.com",
			name: "address",
		});
		expect(input.labels?.[0]?.textContent).toBe("Get the letter");
		expect(input.name).toBe("address");
		expect(input.placeholder).toBe("name@site.com");
		expect(button.textContent).toBe("Send it");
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
