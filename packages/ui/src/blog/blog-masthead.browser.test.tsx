/**
 * Renders `BlogMasthead` in a real browser: the title is a paragraph linking home so the page
 * keeps its own h1, the tagline and mark are optional, and the art band spans the masthead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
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
		let header = mount(
			<BlogMasthead>
				<BlogMasthead.Title>
					<BlogMasthead.TitleLink href="/">Field Notes</BlogMasthead.TitleLink>
				</BlogMasthead.Title>
			</BlogMasthead>,
		);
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
			<BlogMasthead>
				<BlogMasthead.Mark>
					<svg viewBox="0 0 10 10" aria-hidden="true">
						<rect width="10" height="10" />
					</svg>
				</BlogMasthead.Mark>
				<BlogMasthead.Title>
					<BlogMasthead.TitleLink href="/">Field Notes</BlogMasthead.TitleLink>
				</BlogMasthead.Title>
				<BlogMasthead.Tagline>Small fixes, written down.</BlogMasthead.Tagline>
			</BlogMasthead>,
		);
		let mark = header.querySelector("[data-slot=blog-masthead-mark] svg")!.getBoundingClientRect();
		let title = header.querySelector("[data-slot=blog-masthead-title]")!.getBoundingClientRect();
		let tagline = header
			.querySelector("[data-slot=blog-masthead-tagline]")!
			.getBoundingClientRect();
		expect(mark.width).toBeCloseTo(44, 0);
		expect(mark.right).toBeLessThanOrEqual(title.left);
		expect(title.left - mark.right).toBeCloseTo(12, 0);
		expect(tagline.top).toBeGreaterThanOrEqual(title.bottom - 1);
		expect(tagline.left).toBe(title.left);
		let middle = (mark.top + mark.bottom) / 2;
		expect(Math.abs(middle - (title.top + tagline.bottom) / 2)).toBeLessThan(2);
	});

	test("runs the art band the masthead's full width under the title", () => {
		let header = mount(
			<BlogMasthead>
				<BlogMasthead.Title>
					<BlogMasthead.TitleLink href="/">Field Notes</BlogMasthead.TitleLink>
				</BlogMasthead.Title>
				<BlogMasthead.Art>
					<div style={{ blockSize: "120px", background: "teal" }} />
				</BlogMasthead.Art>
			</BlogMasthead>,
			480,
		);
		let art = header.querySelector<HTMLElement>("[data-slot=blog-masthead-art]")!;
		let box = art.getBoundingClientRect();
		expect(box.width).toBeCloseTo(header.getBoundingClientRect().width, 0);
		expect(box.height).toBeCloseTo(120, 0);
		expect(getComputedStyle(art).overflow).toBe("hidden");
		expect(
			box.top -
				header.querySelector("[data-slot=blog-masthead-title]")!.getBoundingClientRect().bottom,
		).toBeCloseTo(20, 0);
	});

	test("runs art written first across the top, with the mark and title under it", () => {
		let header = mount(
			<BlogMasthead>
				<BlogMasthead.Art>
					<div style={{ blockSize: "60px" }} />
				</BlogMasthead.Art>
				<BlogMasthead.Mark>
					<svg viewBox="0 0 10 10" aria-hidden="true">
						<rect width="10" height="10" />
					</svg>
				</BlogMasthead.Mark>
				<BlogMasthead.Title data-slot="site-name">Field Notes</BlogMasthead.Title>
			</BlogMasthead>,
		);
		let art = header.querySelector("[data-slot=blog-masthead-art]")!.getBoundingClientRect();
		let mark = header.querySelector("[data-slot=blog-masthead-mark]")!.getBoundingClientRect();
		let title = header.querySelector("[data-slot=site-name]")!.getBoundingClientRect();
		expect(art.width).toBeCloseTo(header.getBoundingClientRect().width, 0);
		expect(mark.top).toBeGreaterThanOrEqual(art.bottom);
		expect(title.left).toBeGreaterThan(mark.right);
		expect(header.querySelector("[data-slot=site-name] a")).toBeNull();
	});

	test("sets native attributes on the title link", () => {
		let header = mount(
			<BlogMasthead>
				<BlogMasthead.Title>
					<BlogMasthead.TitleLink href="/" aria-current="page">
						Field Notes
					</BlogMasthead.TitleLink>
				</BlogMasthead.Title>
			</BlogMasthead>,
		);
		let link = header.querySelector("[data-slot=blog-masthead-title-link]")!;
		expect(link.getAttribute("aria-current")).toBe("page");
	});
});
