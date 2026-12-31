/**
 * Submits schema-checked fields in a real browser: an invalid default value blocks the submit and
 * shows its message then, an untouched field shows nothing on load, and a reset starts over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import * as s from "@remix-run/data-schema";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { FieldError } from "../components/field-error.js";
import { Input } from "../components/input.js";

import { validate } from "./validate.js";

import "../reset.css";
import "../theme.css";

/** A host on its own, with no scheme in front. */
const Host = s.string().refine((value) => !value.includes("://"), "Leave out https://.");

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in the page and returns its host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** Mounts a form around one domain field and records whether a submit gets through. */
function mountForm(defaultValue: string) {
	let host = mount(
		<form>
			<Input
				aria-label="Domain"
				name="domain"
				defaultValue={defaultValue}
				aria-describedby="domain-error"
				mix={validate(Host)}
			/>
			<FieldError id="domain-error" hidden />
			<button type="submit">Save</button>
			<button type="reset">Reset</button>
		</form>,
	);
	let submitted = vi.fn((event: Event) => event.preventDefault());
	host.querySelector("form")!.addEventListener("submit", submitted);
	return {
		submitted,
		input: host.querySelector("input")!,
		error: host.querySelector<HTMLElement>("#domain-error")!,
		save: host.querySelector<HTMLElement>('[type="submit"]')!,
		reset: host.querySelector<HTMLElement>('[type="reset"]')!,
	};
}

describe("validate", () => {
	test("blocks the submit of an untouched invalid default value", async () => {
		let { submitted, input, error, save } = mountForm("https://acme.com");
		await userEvent.click(save);

		expect(submitted).not.toHaveBeenCalled();
		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(error.hidden).toBe(false);
		expect(error.textContent).toBe("Leave out https://.");
	});

	test("shows nothing on an invalid field nobody touched", async () => {
		let { input, error } = mountForm("https://acme.com");
		await vi.waitFor(() => expect(input.validity.customError).toBe(true));

		expect(input.hasAttribute("aria-invalid")).toBe(false);
		expect(input.matches(":user-invalid")).toBe(false);
		expect(error.hidden).toBe(true);
	});

	test("lets a valid default value through", async () => {
		let { submitted, save } = mountForm("acme.com");
		await userEvent.click(save);
		expect(submitted).toHaveBeenCalledOnce();
	});

	test("checks the default value a reset puts back, and clears the message", async () => {
		let { submitted, input, error, save, reset } = mountForm("https://acme.com");
		await userEvent.click(save);
		await userEvent.fill(input, "acme.com");
		expect(input.validity.valid).toBe(true);

		await userEvent.click(reset);
		await vi.waitFor(() => expect(input.validity.customError).toBe(true));
		expect(error.hidden).toBe(true);

		await userEvent.click(save);
		expect(submitted).not.toHaveBeenCalled();
	});
});
