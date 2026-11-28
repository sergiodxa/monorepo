/**
 * Renders `BlogMasthead` in a real browser: the title is a paragraph linking home so the page
 * keeps its own h1, the tagline and mark are optional, and the art band spans the masthead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { BlogMasthead } from "./blog-masthead.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` into a host `width` pixels wide and returns its header. */
function mount(node: JSX.Element, width = 720): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("header")!;
}

describe("BlogMasthead", () => {
	test("links the title home from a paragraph, leaving the page its h1", () => {
		let header = mount(<BlogMasthead title="Field Notes" href="/" />);
		let title = header.querySelector("[data-slot=blog-masthead-title]")!;
		expect(title.tagName).toBe("P");
		expect(title.querySelector("a")?.getAttribute("href")).toBe("/");
		expect(title.textContent).toBe("Field Notes");
		expect(header.querySelector("h1, h2")).toBeNull();
		expect(header.querySelector("[data-slot=blog-masthead-tagline]")).toBeNull();
		expect(header.querySelector("[data-slot=blog-masthead-mark]")).toBeNull();
		expect(header.querySelector("[data-slot=blog-masthead-art]")).toBeNull();
	});

	test("sets the mark beside the title and the tagline under it", () => {
		let header = mount(
			<BlogMasthead
				title="Field Notes"
				href="/"
				tagline="Small fixes, written down."
				mark={
					<svg viewBox="0 0 10 10" aria-hidden="true">
						<rect width="10" height="10" />
					</svg>
				}
			/>,
		);
		let mark = header.querySelector("[data-slot=blog-masthead-mark] svg")!.getBoundingClientRect();
		let title = header.querySelector("[data-slot=blog-masthead-title]")!.getBoundingClientRect();
		let tagline = header
			.querySelector("[data-slot=blog-masthead-tagline]")!
			.getBoundingClientRect();
		expect(mark.width).toBeCloseTo(44, 0);
		expect(mark.right).toBeLessThanOrEqual(title.left);
		expect(tagline.top).toBeGreaterThanOrEqual(title.bottom - 1);
	});

	test("runs the art band the masthead's full width under the title", () => {
		let header = mount(
			<BlogMasthead
				title="Field Notes"
				href="/"
				art={<div style={{ blockSize: "120px", background: "teal" }} />}
			/>,
			480,
		);
		let art = header.querySelector<HTMLElement>("[data-slot=blog-masthead-art]")!;
		let box = art.getBoundingClientRect();
		expect(box.width).toBeCloseTo(header.getBoundingClientRect().width, 0);
		expect(box.height).toBeCloseTo(120, 0);
		expect(getComputedStyle(art).overflow).toBe("hidden");
		expect(box.top).toBeGreaterThan(
			header.querySelector("[data-slot=blog-masthead-title]")!.getBoundingClientRect().bottom,
		);
	});
});
