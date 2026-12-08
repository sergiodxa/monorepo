/**
 * Renders `BookProse` in a real browser: paragraphs run without space and indent after the
 * first, a paragraph opening a section stays flush, the first letter drops, a break draws as
 * an asterism, and `opening` turns the drop cap and small capitals off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { BookProse } from "./book-prose.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` 480px wide at a 16px body and returns the page. */
function mount(node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "480px";
	host.style.fontSize = "16px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector<HTMLElement>("[data-slot=book-prose]")!;
}

/** Two scenes split by a break, the second opening after a heading. */
function chapter(opening?: BookProse.Opening) {
	return (
		<BookProse opening={opening}>
			<p>The river came up in the night.</p>
			<p>By morning the weir was gone.</p>
			<hr />
			<p>Nobody spoke of it.</p>
			<h3>The Count</h3>
			<p>There were nine boats.</p>
		</BookProse>
	);
}

describe("BookProse", () => {
	test("runs paragraphs together, indenting all but the openers", () => {
		let page = mount(chapter());
		let paragraphs = [...page.querySelectorAll("p")].map((p) => getComputedStyle(p));
		expect(paragraphs.map((style) => style.textIndent)).toEqual(["0px", "24px", "0px", "0px"]);
		expect(
			paragraphs.every((style) => style.marginTop === "0px" && style.marginBottom === "0px"),
		).toBe(true);
	});

	test("drops the first letter and sets the opening lines in small capitals", () => {
		let page = mount(chapter());
		let first = page.querySelector("p")!;
		let letter = getComputedStyle(first, "::first-letter");
		expect(letter.float).toBe("inline-start");
		expect(Number.parseFloat(letter.fontSize)).toBeCloseTo(16 * 3.35, 0);
		expect(getComputedStyle(first, "::first-line").fontVariantCaps).toBe("small-caps");
		let afterBreak = page.querySelectorAll("p")[2]!;
		expect(getComputedStyle(afterBreak, "::first-line").fontVariantCaps).toBe("small-caps");
		expect(getComputedStyle(afterBreak, "::first-letter").float).toBe("none");
	});

	test("draws a section break as an asterism with no rule", () => {
		let page = mount(chapter());
		let rule = page.querySelector("hr")!;
		expect(getComputedStyle(rule).borderTopStyle).toBe("none");
		expect(getComputedStyle(rule, "::after").content).toBe('"⁂"');
		expect(rule.getBoundingClientRect().height).toBeGreaterThan(0);
	});

	test("leaves the drop cap and small capitals off when the opening says so", () => {
		let page = mount(chapter("none"));
		let first = page.querySelector("p")!;
		expect(page.getAttribute("data-opening")).toBe("none");
		expect(getComputedStyle(first, "::first-letter").float).toBe("none");
		expect(getComputedStyle(first, "::first-line").fontVariantCaps).toBe("normal");
		let capsOnly = mount(chapter("small-caps")).querySelector("p")!;
		expect(getComputedStyle(capsOnly, "::first-letter").float).toBe("none");
	});

	test("centres the text on its measure", () => {
		let page = mount(
			<BookProse style={{ "--ui-book-prose-measure": "300px" }}>
				<p>The river came up in the night.</p>
			</BookProse>,
		);
		let box = page.getBoundingClientRect();
		expect(box.width).toBe(300);
		expect(Math.round(box.left)).toBe(
			Math.round(page.parentElement!.getBoundingClientRect().left + 90),
		);
	});
});
