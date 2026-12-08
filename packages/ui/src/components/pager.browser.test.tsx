/**
 * Renders `Pager` in a real browser: the links sit at the row's two ends with their relations
 * and arrows, a lone link keeps its own end, and a status line sits centred between them. A
 * caption stacks over its label, each custom property set on the root restyles the links, and
 * the links stack, each full width, in a narrow pager or with `layout="stack"`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { raw } from "@sdxc/u/general";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { Pager } from "./pager.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** The page before this one in the feed. */
function Newer() {
	return () => <Pager.Previous href="/?page=1">Newer</Pager.Previous>;
}

/** The page after this one in the feed. */
function Older() {
	return () => <Pager.Next href="/?page=3">Older</Pager.Next>;
}

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a pager `width` pixels wide, 600 by default, and returns its `<nav>`. */
function mount(node: RemixNode, width = 600): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("nav")!;
}

/** The link in `nav` with the given slot. */
function link(nav: HTMLElement, slot: "previous" | "next"): HTMLAnchorElement | null {
	return nav.querySelector(`[data-slot="pager-${slot}"]`);
}

describe("Pager", () => {
	test("names the landmark Pagination unless given its own name", () => {
		expect(
			mount(
				<Pager>
					<Older />
				</Pager>,
			).getAttribute("aria-label"),
		).toBe("Pagination");
		mounted?.cleanup();
		document.body.replaceChildren();
		expect(
			mount(
				<Pager aria-label="More posts">
					<Older />
				</Pager>,
			).getAttribute("aria-label"),
		).toBe("More posts");
	});

	test("puts each link at its own end with its relation and a hidden arrow", () => {
		let nav = mount(
			<Pager>
				<Newer />
				<Older />
			</Pager>,
		);
		let row = nav.getBoundingClientRect();
		let previous = link(nav, "previous")!;
		let next = link(nav, "next")!;

		expect(previous.getAttribute("rel")).toBe("prev");
		expect(next.getAttribute("rel")).toBe("next");
		expect(previous.textContent).toBe("Newer");
		expect(previous.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
		expect(previous.getBoundingClientRect().left).toBeCloseTo(row.left, 0);
		expect(next.getBoundingClientRect().right).toBeCloseTo(row.right, 0);
	});

	test("keeps a lone next link at the row's end", () => {
		let nav = mount(
			<Pager>
				<Older />
			</Pager>,
		);

		expect(link(nav, "previous")).toBeNull();
		expect(link(nav, "next")!.getBoundingClientRect().right).toBeCloseTo(
			nav.getBoundingClientRect().right,
			0,
		);
	});

	test("keeps a lone previous link at the row's start", () => {
		let nav = mount(
			<Pager>
				<Newer />
			</Pager>,
		);

		expect(link(nav, "next")).toBeNull();
		expect(link(nav, "previous")!.getBoundingClientRect().left).toBeCloseTo(
			nav.getBoundingClientRect().left,
			0,
		);
	});

	test("takes the relation a link passes", () => {
		let nav = mount(
			<Pager>
				<Pager.Previous href="/?page=3" rel="next">
					Older
				</Pager.Previous>
			</Pager>,
		);

		expect(link(nav, "previous")!.getAttribute("rel")).toBe("next");
	});

	test("centres the status between the links", () => {
		let nav = mount(
			<Pager>
				<Newer />
				<Pager.Status>Page 2 of 5</Pager.Status>
				<Older />
			</Pager>,
		);
		let row = nav.getBoundingClientRect();
		let status = nav.querySelector('[data-slot="pager-status"]')!.getBoundingClientRect();

		expect(status.left + status.width / 2).toBeCloseTo(row.left + row.width / 2, 0);
	});

	test("draws the default bordered link", () => {
		let nav = mount(
			<Pager>
				<Newer />
				<Older />
			</Pager>,
		);
		let style = getComputedStyle(link(nav, "previous")!);

		expect(style.borderTopLeftRadius).toBe("6px");
		expect(style.borderTopWidth).toBe("1px");
		expect(style.paddingTop).toBe("8px");
		expect(style.paddingLeft).toBe("14px");
		expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
	});

	test("stacks a caption over a node label", () => {
		let nav = mount(
			<Pager>
				<Pager.Previous href="/posts/one">
					<Pager.Caption>Previous</Pager.Caption>
					<Pager.Label>
						<em>The first post</em>
					</Pager.Label>
				</Pager.Previous>
				<Pager.Next href="/posts/three">
					<Pager.Caption>Next</Pager.Caption>
					<Pager.Label>The third post</Pager.Label>
				</Pager.Next>
			</Pager>,
		);
		let previous = link(nav, "previous")!;
		let caption = previous.querySelector('[data-slot="pager-caption"]')!;
		let label = previous.querySelector('[data-slot="pager-label"]')!;
		let nextCaption = link(nav, "next")!.querySelector('[data-slot="pager-caption"]')!;
		let nextLabel = link(nav, "next")!.querySelector('[data-slot="pager-label"]')!;

		expect(caption.textContent).toBe("Previous");
		expect(label.querySelector("em")?.textContent).toBe("The first post");
		expect(caption.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			label.getBoundingClientRect().top + 1,
		);
		expect(caption.getBoundingClientRect().left).toBeCloseTo(label.getBoundingClientRect().left, 0);
		expect(nextCaption.getBoundingClientRect().right).toBeCloseTo(
			nextLabel.getBoundingClientRect().right,
			0,
		);
		expect(getComputedStyle(caption).fontSize).toBe("12px");
	});

	test("gives both links one height when one title wraps, and centres the status", () => {
		let nav = mount(
			<Pager mix={[raw({ "--ui-pager-link-inline-size": "100%" })]}>
				<Pager.Previous href="/posts/one">
					<Pager.Caption>Older</Pager.Caption>
					<Pager.Label>A short title</Pager.Label>
				</Pager.Previous>
				<Pager.Status>2 of 4</Pager.Status>
				<Pager.Next href="/posts/three">
					<Pager.Caption>Newer</Pager.Caption>
					<Pager.Label>A much longer title that has to wrap onto a second line here</Pager.Label>
				</Pager.Next>
			</Pager>,
			700,
		);
		let previous = link(nav, "previous")!.getBoundingClientRect();
		let next = link(nav, "next")!.getBoundingClientRect();
		let status = nav.querySelector('[data-slot="pager-status"]')!.getBoundingClientRect();

		expect(next.height).toBeGreaterThan(50);
		expect(previous.height).toBeCloseTo(next.height, 0);
		expect(previous.top).toBeCloseTo(next.top, 0);
		expect(status.top + status.height / 2).toBeCloseTo(next.top + next.height / 2, 0);
	});

	test("restyles the links, caption and status from custom properties set on the root", () => {
		let nav = mount(
			<Pager
				mix={[
					raw({
						"--ui-pager-link-padding": "3px 9px",
						"--ui-pager-link-radius": "999px",
						"--ui-pager-link-border-color": "rgb(1, 2, 3)",
						"--ui-pager-link-bg": "rgb(4, 5, 6)",
						"--ui-pager-link-fg": "rgb(7, 8, 9)",
						"--ui-pager-link-inline-size": "100%",
						"--ui-pager-caption-fg": "rgb(10, 11, 12)",
						"--ui-pager-caption-font-size": "15px",
						"--ui-pager-status-fg": "rgb(13, 14, 15)",
					} satisfies Pager.CustomProperties),
				]}
			>
				<Pager.Previous href="/?page=1">
					<Pager.Caption>Previous</Pager.Caption>
					<Pager.Label>Newer</Pager.Label>
				</Pager.Previous>
				<Pager.Status>Page 2 of 5</Pager.Status>
				<Older />
			</Pager>,
		);
		let previous = link(nav, "previous")!;
		let style = getComputedStyle(previous);
		let caption = getComputedStyle(previous.querySelector('[data-slot="pager-caption"]')!);
		let status = getComputedStyle(nav.querySelector('[data-slot="pager-status"]')!);
		let column = (nav.getBoundingClientRect().width - 2 * 16) / 2;

		expect(style.paddingTop).toBe("3px");
		expect(style.paddingLeft).toBe("9px");
		expect(style.borderTopLeftRadius).toBe("999px");
		expect(style.borderTopColor).toBe("rgb(1, 2, 3)");
		expect(style.backgroundColor).toBe("rgb(4, 5, 6)");
		expect(style.color).toBe("rgb(7, 8, 9)");
		expect(previous.getBoundingClientRect().width).toBeLessThanOrEqual(column);
		expect(previous.getBoundingClientRect().width).toBeGreaterThan(column - 80);
		expect(caption.color).toBe("rgb(10, 11, 12)");
		expect(caption.fontSize).toBe("15px");
		expect(status.color).toBe("rgb(13, 14, 15)");
	});

	test("sets the links' weight and hover colour from custom properties on the root", async () => {
		let nav = mount(
			<Pager
				mix={[
					raw({
						"--ui-pager-link-fg": "rgb(1, 2, 3)",
						"--ui-pager-link-font-weight": "800",
						"--ui-pager-link-hover-fg": "rgb(16, 17, 18)",
					} satisfies Pager.CustomProperties),
				]}
			>
				<Older />
			</Pager>,
		);
		let next = link(nav, "next")!;

		expect(getComputedStyle(next).fontWeight).toBe("800");
		expect(getComputedStyle(next).color).toBe("rgb(1, 2, 3)");
		await userEvent.hover(next);
		for (let animation of document.getAnimations()) animation.finish();
		expect(getComputedStyle(next).color).toBe("rgb(16, 17, 18)");
	});

	test("keeps a medium weight and its colour under the pointer by default", async () => {
		let nav = mount(
			<Pager>
				<Older />
			</Pager>,
		);
		let next = link(nav, "next")!;
		let resting = getComputedStyle(next).color;

		expect(getComputedStyle(next).fontWeight).toBe("500");
		await userEvent.hover(next);
		for (let animation of document.getAnimations()) animation.finish();
		expect(getComputedStyle(next).color).toBe(resting);
	});

	test("lets a caller's data-slot name the root", () => {
		let nav = mount(
			<Pager {...{ "data-slot": "post-pager" }}>
				<Older />
			</Pager>,
		);

		expect(nav.dataset.slot).toBe("post-pager");
	});

	test("stacks previous above next, each full width, in a pager under 30rem", () => {
		let nav = mount(
			<Pager>
				<Newer />
				<Pager.Status>Page 2 of 5</Pager.Status>
				<Older />
			</Pager>,
			320,
		);
		let row = nav.getBoundingClientRect();
		let previous = link(nav, "previous")!.getBoundingClientRect();
		let status = nav.querySelector('[data-slot="pager-status"]')!.getBoundingClientRect();
		let next = link(nav, "next")!.getBoundingClientRect();

		expect(nav.dataset.pagerLayout).toBe("auto");
		expect(previous.width).toBeCloseTo(row.width, 0);
		expect(next.width).toBeCloseTo(row.width, 0);
		expect(previous.bottom).toBeLessThanOrEqual(status.top);
		expect(status.bottom).toBeLessThanOrEqual(next.top);
	});

	test("stacks the links at any width with layout stack", () => {
		let nav = mount(
			<Pager layout="stack">
				<Newer />
				<Older />
			</Pager>,
		);
		let previous = link(nav, "previous")!.getBoundingClientRect();
		let next = link(nav, "next")!.getBoundingClientRect();

		expect(previous.width).toBeCloseTo(600, 0);
		expect(next.width).toBeCloseTo(600, 0);
		expect(previous.bottom).toBeLessThanOrEqual(next.top);
	});

	test("keeps one row in a narrow pager with layout row", () => {
		let nav = mount(
			<Pager layout="row">
				<Newer />
				<Older />
			</Pager>,
			320,
		);
		let previous = link(nav, "previous")!.getBoundingClientRect();
		let next = link(nav, "next")!.getBoundingClientRect();

		expect(previous.top).toBeCloseTo(next.top, 0);
		expect(previous.left).toBeCloseTo(nav.getBoundingClientRect().left, 0);
		expect(next.right).toBeCloseTo(nav.getBoundingClientRect().right, 0);
		expect(getComputedStyle(nav).containerType).toBe("normal");
	});

	test("draws a link alone with the default layout's styles", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(<Pager.Next href="/next">Next</Pager.Next>, { container: host });
		let next = host.querySelector<HTMLAnchorElement>('[data-slot="pager-next"]')!;

		expect(next.getAttribute("rel")).toBe("next");
		expect(getComputedStyle(next).borderTopWidth).toBe("1px");
	});
});
