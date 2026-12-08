/**
 * Renders `BookCover` in a real browser: the jacket keeps 2:3 at any width, its art fills it,
 * a shade runs along the spine edge, and it is one named image or hidden decoration.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { BookCover } from "./book-cover.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` `width` pixels wide and returns the cover. */
function mount(node: RemixNode, width = 180): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector<HTMLElement>("[data-slot=book-cover]")!;
}

/** A plain art panel, enough to measure. */
function art() {
	return (
		<svg viewBox="0 0 200 300">
			<rect width="200" height="300" fill="teal" />
		</svg>
	);
}

describe("BookCover", () => {
	test("keeps a 2:3 jacket that its art fills", () => {
		let cover = mount(<BookCover aria-label="Cover of The Weir">{art()}</BookCover>);
		let box = cover.getBoundingClientRect();
		expect(box.width).toBe(180);
		expect(box.height).toBe(270);
		let svg = cover.querySelector("svg")!.getBoundingClientRect();
		expect(svg.width).toBe(180);
		expect(svg.height).toBe(270);
	});

	test("is one named image when given a name", () => {
		let cover = mount(<BookCover aria-label="Cover of The Weir">{art()}</BookCover>);
		expect(cover.getAttribute("role")).toBe("img");
		expect(cover.getAttribute("aria-label")).toBe("Cover of The Weir");
		expect(cover.hasAttribute("aria-hidden")).toBe(false);
	});

	test("hides itself as decoration without a name", () => {
		let cover = mount(<BookCover>{art()}</BookCover>);
		expect(cover.getAttribute("aria-hidden")).toBe("true");
		expect(cover.hasAttribute("role")).toBe(false);
	});

	test("shades the spine edge and rounds only the fore edge", () => {
		let cover = mount(
			<BookCover style={{ "--ui-book-cover-spine-width": "10px" }}>{art()}</BookCover>,
		);
		let shade = getComputedStyle(cover, "::after");
		expect(shade.width).toBe("10px");
		expect(shade.left).toBe("0px");
		expect(shade.backgroundImage).toContain("linear-gradient");
		let style = getComputedStyle(cover);
		expect(style.borderTopLeftRadius).toBe("1px");
		expect(style.borderTopRightRadius).toBe("3px");
	});
});
