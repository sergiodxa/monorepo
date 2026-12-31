/**
 * Copies each loading loop's rules through `cssText`, as Remix does when it hydrates a page, and
 * checks in a real browser that the fade in and out survives the copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { expect, onTestFinished, test } from "vitest";

import { pulse, shimmer, spin, textShimmer } from "./keyframes.js";

/** Swaps every adopted sheet for one parsed from its own serialized text. */
function reserializeStyles(): void {
	document.adoptedStyleSheets = document.adoptedStyleSheets.map((sheet) => {
		let copy = new CSSStyleSheet();
		copy.replaceSync([...sheet.cssRules].map((rule) => rule.cssText).join("\n"));
		return copy;
	});
}

test.each([
	["spin", spin()],
	["pulse", pulse()],
	["shimmer", shimmer()],
	["textShimmer", textShimmer()],
])("%s keeps its fade when its rules are copied through cssText", (_, loop) => {
	let mounted = render(<span mix={loop}>Loading</span>);
	let sheets = [...document.adoptedStyleSheets];
	onTestFinished(() => {
		document.adoptedStyleSheets = sheets;
		mounted.cleanup();
	});
	let host = mounted.$("span")!;
	let written = getComputedStyle(host).transition;
	expect(written).toContain("opacity 0.15s");
	expect(written).toContain("display 0.15s ease-out allow-discrete");

	reserializeStyles();

	expect(getComputedStyle(host).transition).toBe(written);
});
