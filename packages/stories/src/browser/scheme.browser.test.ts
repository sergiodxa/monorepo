/**
 * Tests that a story's page takes one color scheme throughout, and that a page made for a
 * single scheme keeps it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test } from "vitest";

import { followScheme } from "./scheme.js";

/** The page's declaration, as its own stylesheet or `<head>` would carry it. */
let declared: Element[] = [];

afterEach(() => {
	for (let element of declared.splice(0)) element.remove();
	document.documentElement.removeAttribute("style");
});

/** Adds `html` to the page's head. */
function declare(html: string) {
	document.head.insertAdjacentHTML("beforeend", html);
	declared.push(document.head.lastElementChild!);
}

/** The scheme the page ends up in. */
function scheme(): string {
	return getComputedStyle(document.documentElement).colorScheme;
}

/** What the page's media queries report. */
function preferred(): string {
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

test("pins a page whose styles support both schemes", () => {
	declare("<style>html { color-scheme: light dark }</style>");
	followScheme();
	expect(scheme()).toBe(preferred());
});

test("pins a page whose meta tag supports both schemes", () => {
	declare('<meta name="color-scheme" content="light dark">');
	followScheme();
	expect(scheme()).toBe(preferred());
});

test("leaves a page made for one scheme as it is", () => {
	declare("<style>html { color-scheme: dark }</style>");
	followScheme();
	expect(scheme()).toBe("dark");
	expect(document.documentElement.style.colorScheme).toBe("");
});
