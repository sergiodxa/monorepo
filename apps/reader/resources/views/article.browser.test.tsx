/**
 * Holds what a publisher sent to what it means once the app's own styles have cleared the
 * browser's: a list still says it is one, and its order still shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import Article from "~/resources/views/article";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** The marker drawn beside the items of the first list matching `selector`. */
function marker(html: string, selector: string) {
	mounted = render(<Article html={html} />);
	let list = mounted.container.querySelector(selector);
	if (!list) throw new Error("The article drew no list");
	return getComputedStyle(list).listStyleType;
}

describe("Article", () => {
	test("marks each item of a list", () => {
		expect(marker("<ul><li>Bicycles travel free.</li></ul>", "ul")).toBe("disc");
	});

	test("tells a list inside another from the one holding it", () => {
		expect(marker("<ul><li>Fares<ul><li>Single</li></ul></li></ul>", "ul ul")).toBe("circle");
	});

	test("numbers each step of an ordered list", () => {
		expect(marker("<ol><li>Tickets go on sale.</li></ol>", "ol")).toBe("decimal");
	});
});
