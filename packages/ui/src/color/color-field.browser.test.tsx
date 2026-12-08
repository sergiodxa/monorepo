/**
 * Checks that ColorField wires its label and description parts to the colour input
 * through the ids it generates, and draws the swatch beside the field, in a real browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, expect, test } from "vitest";

import { ColorField } from "./color-field.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

test("ties its label and description to the input and draws the swatch", () => {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(
		<ColorField name="accent" defaultValue="#3b82f6">
			<ColorField.Label>Accent</ColorField.Label>
			<ColorField.Description>Used for links.</ColorField.Description>
		</ColorField>,
		{ container: host },
	);

	let input = host.querySelector("input")!;
	let description = host.querySelector('[data-field-part="description"]')!;
	expect(input.labels?.length).toBe(1);
	expect(input.getAttribute("aria-describedby")).toBe(description.id);
	expect(host.querySelector('[data-slot="color-field"] [data-slot="swatch"]')).not.toBeNull();
});
