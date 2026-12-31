/**
 * Renders `FilterLinks` in a real browser: a named landmark marking the current filter, counts
 * after labels, one line scrolling sideways on a narrow screen. Each custom property set on the
 * root restyles the links, a negative overlap joins bordered links into one segmented line, and
 * each link takes a caller's label node, styles and attributes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { raw } from "@sdxc/u/general";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { FilterLinks } from "./filter-links.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** One filter the tests draw. */
interface Item {
	label: string;
	href: string;
	count?: number;
	current?: boolean;
}

/** Six filters, more than a phone-width row fits on one line. */
const ITEMS: Item[] = [
	{ label: "Everything", href: "/", count: 128, current: true },
	{ label: "Articles", href: "/?type=articles", count: 41 },
	{ label: "Tutorials", href: "/?type=tutorials", count: 23 },
	{ label: "Notes", href: "/?type=notes", count: 37 },
	{ label: "Links", href: "/?type=links", count: 19 },
	{ label: "Glossary", href: "/?type=glossary" },
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts the row `width` pixels wide and returns its `<nav>`. */
function mount(
	width: number,
	props: Partial<FilterLinks.Props> = {},
	children: JSX.Element | JSX.Element[] = ITEMS.map((item) => (
		<FilterLinks.Link href={item.href} current={item.current}>
			{item.label}
			{item.count === undefined ? null : <FilterLinks.Count>{item.count}</FilterLinks.Count>}
		</FilterLinks.Link>
	)),
): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<FilterLinks aria-label="Filter by type" {...props}>
			{children}
		</FilterLinks>,
		{ container: host },
	);
	return host.querySelector("nav")!;
}

/** Every custom property the row reads, each set to a value unlike its default. */
const OVERRIDES = {
	"--ui-filter-links-gap": "20px",
	"--ui-filter-links-link-padding": "3px 9px",
	"--ui-filter-links-link-radius": "2px",
	"--ui-filter-links-link-border-width": "3px",
	"--ui-filter-links-link-border-style": "dashed",
	"--ui-filter-links-link-border-color": "rgb(1, 2, 3)",
	"--ui-filter-links-link-bg": "rgb(4, 5, 6)",
	"--ui-filter-links-link-fg": "rgb(7, 8, 9)",
	"--ui-filter-links-link-font-family": "monospace",
	"--ui-filter-links-link-font-size": "19px",
	"--ui-filter-links-link-font-weight": "800",
	"--ui-filter-links-link-text-transform": "uppercase",
	"--ui-filter-links-link-letter-spacing": "2px",
	"--ui-filter-links-current-bg": "rgb(10, 11, 12)",
	"--ui-filter-links-current-fg": "rgb(13, 14, 15)",
	"--ui-filter-links-current-border-color": "rgb(16, 17, 18)",
	"--ui-filter-links-count-opacity": "0.4",
} satisfies FilterLinks.CustomProperties;

describe("FilterLinks", () => {
	test("names the landmark and links every filter", () => {
		let nav = mount(800);
		let links = [...nav.querySelectorAll("a")];

		expect(nav.getAttribute("aria-label")).toBe("Filter by type");
		expect(links.map((link) => link.getAttribute("href"))).toEqual(ITEMS.map((item) => item.href));
		expect(links[1]!.textContent).toBe("Articles41");
		expect(links[5]!.querySelector('[data-slot="filter-links-count"]')).toBeNull();
	});

	test("marks only the current filter as the current page", () => {
		let nav = mount(800);
		let current = [...nav.querySelectorAll("a[aria-current]")];

		expect(current).toHaveLength(1);
		expect(current[0]!.getAttribute("aria-current")).toBe("page");
		expect(current[0]!.textContent).toBe("Everything128");
	});

	test("keeps one line on a phone and scrolls sideways with no scrollbar", () => {
		let nav = mount(320);
		let tops = new Set(
			[...nav.querySelectorAll("li")].map((item) => Math.round(item.getBoundingClientRect().top)),
		);

		expect(tops.size).toBe(1);
		expect(nav.scrollWidth).toBeGreaterThan(nav.clientWidth);
		expect(nav.offsetHeight).toBe(nav.clientHeight);
		expect(getComputedStyle(nav).overflowX).toBe("auto");
		expect(getComputedStyle(nav).scrollbarWidth).toBe("none");
	});

	test("lays every filter on one line without scrolling when it fits", () => {
		let nav = mount(1000);

		expect(nav.scrollWidth).toBe(nav.clientWidth);
	});

	test("draws the default pill, padding and colours", () => {
		let nav = mount(1000);
		let link = getComputedStyle(nav.querySelectorAll("a")[1]!);
		let current = getComputedStyle(nav.querySelector("a[aria-current]")!);

		expect(link.borderTopLeftRadius).toBe("9999px");
		expect(link.borderTopWidth).toBe("0px");
		expect(link.paddingTop).toBe("6px");
		expect(link.paddingLeft).toBe("14px");
		expect(link.fontSize).toBe("14px");
		expect(link.fontWeight).toBe("500");
		expect(link.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		expect(current.color).not.toBe(link.color);
		expect(getComputedStyle(nav.querySelector("ul")!).columnGap).toBe("6px");
	});

	test("restyles every link from custom properties set on the root", () => {
		let nav = mount(1000, { mix: [raw(OVERRIDES)] });
		let link = getComputedStyle(nav.querySelectorAll("a")[1]!);
		let current = getComputedStyle(nav.querySelector("a[aria-current]")!);
		let count = getComputedStyle(nav.querySelector('[data-slot="filter-links-count"]')!);

		expect(getComputedStyle(nav.querySelector("ul")!).columnGap).toBe("20px");
		expect(link.paddingTop).toBe("3px");
		expect(link.paddingLeft).toBe("9px");
		expect(link.borderTopLeftRadius).toBe("2px");
		expect(link.borderTopWidth).toBe("3px");
		expect(link.borderTopStyle).toBe("dashed");
		expect(link.borderTopColor).toBe("rgb(1, 2, 3)");
		expect(link.backgroundColor).toBe("rgb(4, 5, 6)");
		expect(link.color).toBe("rgb(7, 8, 9)");
		expect(link.fontFamily).toBe("monospace");
		expect(link.fontSize).toBe("19px");
		expect(link.fontWeight).toBe("800");
		expect(link.textTransform).toBe("uppercase");
		expect(link.letterSpacing).toBe("2px");
		expect(current.backgroundColor).toBe("rgb(10, 11, 12)");
		expect(current.color).toBe("rgb(13, 14, 15)");
		expect(current.borderTopColor).toBe("rgb(16, 17, 18)");
		expect(count.opacity).toBe("0.4");
	});

	test("takes a node label, styles and attributes on each link", () => {
		let nav = mount(1000, {}, [
			<FilterLinks.Link
				href="/?type=notes"
				data-kind="note"
				mix={[raw({ backgroundColor: "rgb(20, 30, 40)" })]}
			>
				<span data-dot />
				Notes
			</FilterLinks.Link>,
			<FilterLinks.Link href="/?type=links">Links</FilterLinks.Link>,
		]);
		let [notes, links] = [...nav.querySelectorAll("a")];

		expect(notes!.querySelector("[data-dot]")).not.toBeNull();
		expect(notes!.textContent).toBe("Notes");
		expect(notes!.dataset.kind).toBe("note");
		expect(getComputedStyle(notes!).backgroundColor).toBe("rgb(20, 30, 40)");
		expect(links!.dataset.kind).toBeUndefined();
		expect(links!.getAttribute("href")).toBe("/?type=links");
	});

	test("wraps onto more lines instead of scrolling when asked", () => {
		let nav = mount(320, { wrap: true });
		let tops = new Set(
			[...nav.querySelectorAll("li")].map((item) => Math.round(item.getBoundingClientRect().top)),
		);

		expect(tops.size).toBeGreaterThan(1);
		expect(nav.scrollWidth).toBe(nav.clientWidth);
		expect(getComputedStyle(nav).overflowX).toBe("visible");
	});

	test("restyles each count's typeface, size and colour from the root", () => {
		let nav = mount(1000, {
			mix: [
				raw({
					"--ui-filter-links-count-font-family": "monospace",
					"--ui-filter-links-count-font-size": "11px",
					"--ui-filter-links-count-fg": "rgb(21, 22, 23)",
				} satisfies FilterLinks.CustomProperties),
			],
		});
		let count = getComputedStyle(nav.querySelectorAll('[data-slot="filter-links-count"]')[1]!);

		expect(count.fontFamily).toBe("monospace");
		expect(count.fontSize).toBe("11px");
		expect(count.color).toBe("rgb(21, 22, 23)");
	});

	test("keeps a count in its link's colour by default", () => {
		let nav = mount(1000);
		let link = nav.querySelectorAll("a")[1]!;

		expect(getComputedStyle(link.querySelector('[data-slot="filter-links-count"]')!).color).toBe(
			getComputedStyle(link).color,
		);
	});

	test("recolours a link's border under the pointer from the root", async () => {
		let nav = mount(1000, {
			mix: [
				raw({
					"--ui-filter-links-link-border-width": "1px",
					"--ui-filter-links-link-border-color": "rgb(1, 2, 3)",
					"--ui-filter-links-link-hover-border-color": "rgb(24, 25, 26)",
				} satisfies FilterLinks.CustomProperties),
			],
		});
		let link = nav.querySelectorAll("a")[1]!;

		expect(getComputedStyle(link).borderTopColor).toBe("rgb(1, 2, 3)");
		await userEvent.hover(link);
		for (let animation of document.getAnimations()) animation.finish();
		expect(getComputedStyle(link).borderTopColor).toBe("rgb(24, 25, 26)");
	});

	test("lets a caller's data-slot name the root", () => {
		let nav = mount(1000, { "data-slot": "kind-filter" } as Partial<FilterLinks.Props>);

		expect(nav.dataset.slot).toBe("kind-filter");
	});

	test("joins bordered links into one line with a negative overlap, the current one on top", () => {
		let nav = mount(1000, {
			mix: [
				raw({
					"--ui-filter-links-gap": "0px",
					"--ui-filter-links-link-border-width": "1px",
					"--ui-filter-links-link-overlap": "-1px",
				} satisfies FilterLinks.CustomProperties),
			],
		});
		let [first, second] = [...nav.querySelectorAll("li")];
		let links = [...nav.querySelectorAll("a")];

		expect(getComputedStyle(first!).marginInlineStart).toBe("0px");
		expect(getComputedStyle(second!).marginInlineStart).toBe("-1px");
		expect(links[1]!.getBoundingClientRect().left).toBeCloseTo(
			links[0]!.getBoundingClientRect().right - 1,
			1,
		);
		expect(getComputedStyle(links[0]!).zIndex).toBe("1");
		expect(getComputedStyle(links[1]!).zIndex).toBe("auto");
	});

	test("leaves the links apart by default", () => {
		let nav = mount(1000);
		let items = [...nav.querySelectorAll("li")];

		expect(items.map((item) => getComputedStyle(item).marginInlineStart)).toEqual(
			items.map(() => "0px"),
		);
	});

	test("sets wrapped links where the root's justify-content puts them", () => {
		let nav = mount(1000, { wrap: true, mix: [raw({ justifyContent: "center" })] });
		let links = [...nav.querySelectorAll("a")];
		let box = nav.getBoundingClientRect();
		let before = links[0]!.getBoundingClientRect().left - box.left;
		let after = box.right - links.at(-1)!.getBoundingClientRect().right;

		expect(before).toBeGreaterThan(10);
		expect(before).toBeCloseTo(after, 0);
	});
});
