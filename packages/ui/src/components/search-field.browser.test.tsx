/**
 * Renders `SearchField` in a real browser and checks how the field gets cleared: the native
 * cancel button stays available while the clear button is still hidden, as it is with script
 * off, and gives way to the clear button once script reveals it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { SearchField } from "./search-field.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a field with a clear button and returns its input and button. */
function mount() {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(
		<SearchField aria-label="Search">
			<SearchField.Control>
				<SearchField.Input id="probe-search" name="q" />
				<SearchField.Clear commandfor="probe-search" aria-label="Clear search" />
			</SearchField.Control>
		</SearchField>,
		{ container: host },
	);
	return {
		input: host.querySelector<HTMLInputElement>("input")!,
		clear: host.querySelector<HTMLButtonElement>('[data-slot="clear"]')!,
	};
}

/** The pseudo-element the user agent draws its own cancel button as. */
const NATIVE_CANCEL = "::-webkit-search-cancel-button";

/** A nested rule's selector with each `&` resolved against the rules that enclose it. */
function resolvedSelector(rule: CSSStyleRule): string {
	let parent = rule.parentRule;
	while (parent !== null && !(parent instanceof CSSStyleRule)) parent = parent.parentRule;
	if (parent === null) return rule.selectorText;
	return rule.selectorText.replaceAll("&", `:is(${resolvedSelector(parent)})`);
}

/** Every style rule in the document's sheets, adopted ones included, nested ones flattened. */
function styleRules(): CSSStyleRule[] {
	let found: CSSStyleRule[] = [];
	let walk = (rules: CSSRuleList) => {
		for (let rule of rules) {
			if (rule instanceof CSSStyleRule) found.push(rule);
			if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
		}
	};
	for (let sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) walk(sheet.cssRules);
	return found;
}

/**
 * Whether a rule hides `input`'s native cancel button. Chromium computes no style for that
 * pseudo-element through `getComputedStyle`, so the check matches each hiding rule's selector,
 * minus the pseudo-element, against the live input.
 */
function hidesNativeCancel(input: HTMLInputElement): boolean {
	return styleRules().some((rule) => {
		if (!rule.selectorText.endsWith(NATIVE_CANCEL) || rule.style.display !== "none") return false;
		return input.matches(resolvedSelector(rule).slice(0, -NATIVE_CANCEL.length));
	});
}

describe("SearchField clearing", () => {
	test("keeps the native cancel button while the clear button is still hidden", () => {
		let { input, clear } = mount();
		/** A value the clear button's script never saw, which is the page with script off. */
		input.value = "remix";

		expect(clear.hidden).toBe(true);
		expect(hidesNativeCancel(input)).toBe(false);
	});

	test("hides the native cancel button once the clear button shows", () => {
		let { input, clear } = mount();
		input.value = "remix";
		input.dispatchEvent(new Event("input", { bubbles: true }));

		expect(clear.hidden).toBe(false);
		expect(hidesNativeCancel(input)).toBe(true);
	});

	test("hides the native cancel button on an input with no clear button", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<SearchField aria-label="Search">
				<SearchField.Input name="q" defaultValue="remix" />
			</SearchField>,
			{ container: host },
		);

		expect(hidesNativeCancel(host.querySelector("input")!)).toBe(true);
	});

	test("empties the input when the clear button is pressed", () => {
		let { input, clear } = mount();
		input.value = "remix";
		input.dispatchEvent(new Event("input", { bubbles: true }));
		clear.click();

		expect(input.value).toBe("");
		expect(clear.hidden).toBe(true);
	});
});
