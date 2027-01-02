/**
 * Tests for {@link DocsNav} in a real browser: a long sidebar opens scrolled to the current
 * page, groups fold natively and open around the current page, and the title filter keeps
 * matches with their groups, says when nothing matches, and restores the tree when cleared.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { facing, rightToLeft } from "../test/direction.js";

import type { DocsTree } from "./utils/docs-tree.js";

import { DocsNav } from "./docs-nav.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.innerHTML = "";
});

/** Forty pages in one section, then a section with a group, so the current page sits far down. */
const TREE: DocsTree = {
	label: "Documentation",
	sections: [
		{
			title: "Guides",
			items: Array.from({ length: 40 }, (_, index) => ({
				title: `Guide ${index + 1}`,
				href: `/docs/guide-${index + 1}`,
			})),
		},
		{
			title: "Alerts",
			items: [
				{ title: "Overview", href: "/docs/alerts" },
				{
					title: "Channels",
					items: [
						{ title: "Email", href: "/docs/alerts/email" },
						{ title: "Webhooks", href: "/docs/alerts/webhooks", badge: "New" },
					],
				},
			],
		},
	],
};

/** The filter every filtering test draws above the tree. */
const FILTER = (
	<DocsNav.Filter>
		<DocsNav.FilterLabel>Filter pages</DocsNav.FilterLabel>
		<DocsNav.FilterInput placeholder="Filter" />
		<DocsNav.FilterEmpty>No page matches</DocsNav.FilterEmpty>
	</DocsNav.Filter>
);

/** Mounts the nav inside a 240px scrolling column, the way a sticky sidebar holds it. */
function mountNav(props: Partial<DocsNav.Props> = {}) {
	mounted = render(
		<aside id="column" style="block-size: 240px; overflow-y: auto; inline-size: 260px">
			<DocsNav tree={TREE} activePath="/docs/alerts/webhooks" {...props} />
		</aside>,
	);
}

/** Types `value` into the filter field. */
function type(value: string) {
	let input = document.querySelector<HTMLInputElement>("[data-docs-nav] input")!;
	input.value = value;
	input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** The titles of the page links a reader can see. */
function visibleTitles(): string[] {
	return [...document.querySelectorAll<HTMLAnchorElement>("[data-docs-nav] nav a")]
		.filter((link) => link.checkVisibility())
		.map((link) => link.textContent!.replace("New", "").trim());
}

describe("DocsNav", () => {
	test("names its landmark from the tree and marks the current page", () => {
		mountNav();
		let nav = document.querySelector('nav[aria-label="Documentation"]')!;
		let current = nav.querySelectorAll('[aria-current="page"]');
		expect(current).toHaveLength(1);
		expect(current[0]!.getAttribute("href")).toBe("/docs/alerts/webhooks");
	});

	test("opens scrolled to the current page", async () => {
		mountNav();
		await new Promise((resolve) => requestAnimationFrame(resolve));
		let column = document.getElementById("column")!;
		let link = document.querySelector('[aria-current="page"]')!.getBoundingClientRect();
		let box = column.getBoundingClientRect();
		expect(column.scrollTop).toBeGreaterThan(0);
		expect(link.top).toBeGreaterThanOrEqual(box.top);
		expect(link.bottom).toBeLessThanOrEqual(box.bottom);
	});

	test("folds groups natively, keeping the current page's group open", () => {
		mountNav({ collapseGroups: true, activePath: "/docs/guide-2" });
		let group = document.querySelector<HTMLDetailsElement>("[data-docs-nav] details")!;
		expect(group.open).toBe(false);
		mounted?.cleanup();
		mountNav({ collapseGroups: true });
		expect(document.querySelector<HTMLDetailsElement>("[data-docs-nav] details")!.open).toBe(true);
	});

	test("names the field by its label part and draws the footer under the tree", () => {
		mountNav({
			children: (
				<>
					<DocsNav.Footer>
						<a href="/support">Contact support</a>
					</DocsNav.Footer>
					{FILTER}
				</>
			),
		});
		let input = document.querySelector<HTMLInputElement>("[data-docs-nav] input")!;
		let root = document.querySelector<HTMLElement>("[data-docs-nav]")!;
		let order = [...root.querySelectorAll("form:not([hidden]), nav, [data-docs-nav-footer]")].map(
			(element) => element.tagName,
		);

		expect(input.labels?.[0]?.textContent).toBe("Filter pages");
		expect(order).toEqual(["FORM", "NAV", "DIV"]);
		expect(root.querySelectorAll("[data-docs-nav-footer]")).toHaveLength(1);
	});

	test("draws no field without a filter and shows it with one", () => {
		mountNav();
		expect(document.querySelector("[data-docs-nav] input")).toBeNull();
		mounted?.cleanup();
		mountNav({ children: FILTER });
		expect(
			document.querySelector<HTMLInputElement>("[data-docs-nav] input")!.checkVisibility(),
		).toBe(true);
	});

	test("filters as the reader types, keeping Enter from reloading the page", () => {
		mountNav({ children: FILTER });
		let form = document.querySelector<HTMLFormElement>("[data-docs-nav] form:not([hidden])")!;
		let submit = new SubmitEvent("submit", { bubbles: true, cancelable: true });
		form.dispatchEvent(submit);
		expect(submit.defaultPrevented).toBe(true);
	});

	test("renders the query a page was asked with already filtered", () => {
		mountNav({
			query: "webhook",
			children: FILTER,
			collapseGroups: true,
			activePath: "/docs/guide-1",
		});
		expect(document.querySelector<HTMLInputElement>("[data-docs-nav] input")!.value).toBe(
			"webhook",
		);
		expect(visibleTitles()).toEqual(["Webhooks"]);
	});

	test("copies ?filter= from the address into an empty field and applies it", () => {
		history.replaceState(null, "", "/docs/guide-1?filter=webhook");
		mountNav({ children: FILTER, collapseGroups: true, activePath: "/docs/guide-1" });
		expect(document.querySelector<HTMLInputElement>("[data-docs-nav] input")!.value).toBe(
			"webhook",
		);
		expect(visibleTitles()).toEqual(["Webhooks"]);
		history.replaceState(null, "", "/");
	});

	test("folds a group the query opened once the reader clears it", () => {
		mountNav({
			query: "webhook",
			children: FILTER,
			collapseGroups: true,
			activePath: "/docs/guide-1",
		});
		type("");
		expect(visibleTitles()).toHaveLength(41);
		expect(document.querySelector<HTMLDetailsElement>("[data-docs-nav] details")!.open).toBe(false);
	});

	test("filters by title, keeping a match's group open and hiding empty sections", () => {
		mountNav({ children: FILTER, collapseGroups: true, activePath: "/docs/guide-1" });
		type("webhook");
		expect(visibleTitles()).toEqual(["Webhooks"]);
		expect(document.querySelector<HTMLDetailsElement>("[data-docs-nav] details")!.open).toBe(true);
		expect(document.querySelector<HTMLElement>("[data-docs-nav-section]")!.hidden).toBe(true);
	});

	test("stays filtered when a page reload resets the nav to the server's markup", async () => {
		mountNav({ children: FILTER, collapseGroups: true, activePath: "/docs/guide-1" });
		type("webhook");
		for (let element of document.querySelectorAll<HTMLElement>("[data-docs-nav] [hidden]")) {
			if (!element.closest("[data-docs-nav-empty]")) element.removeAttribute("hidden");
		}
		for (let group of document.querySelectorAll<HTMLDetailsElement>("[data-docs-nav] details"))
			group.open = false;
		await expect.poll(visibleTitles).toEqual(["Webhooks"]);
	});

	test("lets a reader fold a group while the filter is on", async () => {
		mountNav({ children: FILTER, collapseGroups: true, activePath: "/docs/guide-1" });
		type("webhook");
		let group = [...document.querySelectorAll<HTMLDetailsElement>("[data-docs-nav] details")].find(
			(details) => details.open,
		)!;
		group.open = false;
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(group.open).toBe(false);
	});

	test("keeps every page of a group whose own title matches", () => {
		mountNav({ children: FILTER });
		type("channels");
		expect(visibleTitles()).toEqual(["Email", "Webhooks"]);
	});

	test("says when nothing matches, and restores the tree when cleared", () => {
		mountNav({ children: FILTER, collapseGroups: true, activePath: "/docs/guide-1" });
		type("zzz");
		let empty = document.querySelector<HTMLElement>("[data-docs-nav-empty]")!;
		expect(empty.hidden).toBe(false);
		expect(empty.textContent).toBe("No page matches");
		type("");
		expect(empty.hidden).toBe(true);
		expect(visibleTitles()).toHaveLength(41);
		expect(document.querySelector<HTMLDetailsElement>("[data-docs-nav] details")!.open).toBe(false);
	});

	test("fits a 320px phone drawer without overflowing", () => {
		mounted = render(
			<div style="inline-size: 288px">
				<DocsNav tree={TREE} activePath="/docs/alerts">
					{FILTER}
				</DocsNav>
			</div>,
		);
		let root = document.querySelector<HTMLElement>("[data-docs-nav]")!;
		let wide = [...root.querySelectorAll<HTMLElement>("*")]
			.filter(
				(node) => node.getBoundingClientRect().right > root.getBoundingClientRect().right + 0.5,
			)
			.map(
				(node) =>
					`${node.tagName}.${node.dataset.slot ?? ""} ${node.getBoundingClientRect().width}`,
			);
		expect(wide).toEqual([]);
	});

	test("draws the footer flush with the nav's edge, so self-padded links line up with the rows", () => {
		mountNav({
			children: (
				<DocsNav.Footer>
					<a href="/support" style="display: block; padding-inline: 0.625rem">
						Contact support
					</a>
				</DocsNav.Footer>
			),
		});
		let footer = document.querySelector<HTMLElement>("[data-docs-nav-footer] a")!;
		let row = document.querySelector<HTMLElement>('[data-docs-nav] nav a[href="/docs/guide-1"]')!;
		expect(footer.getBoundingClientRect().left).toBeCloseTo(row.getBoundingClientRect().left, 0);
	});
});

describe("DocsNav right to left", () => {
	test("points a closed group's chevron left and an open one's down", () => {
		rightToLeft();
		mountNav();
		let chevron = document.querySelector<SVGElement>("[data-docs-nav] summary svg")!;
		chevron.style.transition = "none";
		let group = chevron.closest("details")!;

		group.open = false;
		expect(facing(chevron, "right")).toBe("left");
		group.open = true;
		expect(facing(chevron, "right")).toBe("down");
	});
});
