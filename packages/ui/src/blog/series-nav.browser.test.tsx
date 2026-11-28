/**
 * Renders `SeriesNav` in a real browser: the landmark is named by the series, the eyebrow
 * counts the current part, the current part is marked and unlinked, the next part is linked,
 * and the collapsible form starts open inside a native `<details>`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { SeriesNav as SeriesNavTypes } from "./series-nav.js";

import { SeriesNav } from "./series-nav.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** Three parts with the second being read. */
const PARTS: SeriesNavTypes.Part[] = [
	{ title: "The change log", href: "/sync-1" },
	{ title: "Merging", href: "/sync-2", current: true },
	{ title: "Clocks", href: "/sync-3" },
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a series box and returns its `<nav>`. */
function mount(props: Partial<SeriesNavTypes.Props> = {}): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "360px";
	document.body.appendChild(host);
	mounted = render(<SeriesNav title="Sync from scratch" parts={PARTS} {...props} />, {
		container: host,
	});
	return host.querySelector("nav")!;
}

describe("SeriesNav", () => {
	test("names the landmark by the series and counts the current part", () => {
		let nav = mount({ href: "/series/sync" });
		let titleId = nav.getAttribute("aria-labelledby")!;
		expect(document.getElementById(titleId)?.textContent).toBe("Sync from scratch");
		expect(nav.querySelector("[data-slot=series-nav-label]")?.textContent).toBe(
			"Series · Part 2 of 3",
		);
		expect(nav.querySelector<HTMLAnchorElement>("[data-slot=series-nav-title] a")?.href).toMatch(
			/\/series\/sync$/,
		);
	});

	test("marks the current part unlinked and links every other part in order", () => {
		let nav = mount();
		let items = [...nav.querySelectorAll("ol > li")];
		expect(items.map((item) => item.textContent)).toEqual([
			"1.The change log",
			"2.Merging",
			"3.Clocks",
		]);
		let current = nav.querySelector("[aria-current=page]")!;
		expect(current.tagName).toBe("SPAN");
		expect(current.textContent).toBe("Merging");
		expect([...nav.querySelectorAll("ol a")].map((link) => link.getAttribute("href"))).toEqual([
			"/sync-1",
			"/sync-3",
		]);
	});

	test("links the next part, and leaves it out on the last part", () => {
		let next = mount().querySelector("[data-slot=series-nav-next]")!;
		expect(next.getAttribute("href")).toBe("/sync-3");
		expect(next.textContent).toBe("Next: Clocks →");
		document.body.replaceChildren();
		let last = mount({
			parts: PARTS.map((part, index) => ({ ...part, current: index === 2 })),
		});
		expect(last.querySelector("[data-slot=series-nav-next]")).toBeNull();
	});

	test("takes its copy from props", () => {
		let nav = mount({
			label: "Serie",
			progress: (part, total) => `Parte ${part} de ${total}`,
			nextLabel: "Siguiente",
		});
		expect(nav.querySelector("[data-slot=series-nav-label]")?.textContent).toBe(
			"Serie · Parte 2 de 3",
		);
		expect(nav.querySelector("[data-slot=series-nav-next]")?.textContent).toContain("Siguiente:");
	});

	test("folds the parts into a details element that starts open", () => {
		let nav = mount({ collapsible: true });
		let details = nav.querySelector("details")!;
		expect(details.open).toBe(true);
		expect(details.querySelector("summary [data-slot=series-nav-title]")).not.toBeNull();
		let list = details.querySelector("ol")!;
		expect(list.checkVisibility()).toBe(true);
		details.open = false;
		expect(list.checkVisibility()).toBe(false);
	});
});

describe("SeriesNav additions", () => {
	test("shows lastLabel in place of the next link on the last part only", () => {
		let ending = mount({
			lastLabel: "The end of the series",
			parts: PARTS.map((part, index) => ({ ...part, current: index === PARTS.length - 1 })),
		});
		expect(ending.querySelector("[data-slot=series-nav-next]")).toBeNull();
		expect(ending.querySelector("[data-slot=series-nav-last]")?.textContent).toBe(
			"The end of the series",
		);
		mounted?.cleanup();
		document.body.replaceChildren();

		let middle = mount({ lastLabel: "The end of the series" });
		expect(middle.querySelector("[data-slot=series-nav-last]")).toBeNull();
		expect(middle.querySelector("[data-slot=series-nav-next]")).not.toBeNull();
	});

	test("shows nothing after the last part by default", () => {
		let nav = mount({
			parts: PARTS.map((part, index) => ({ ...part, current: index === PARTS.length - 1 })),
		});
		expect(nav.querySelector("[data-slot=series-nav-last]")).toBeNull();
		expect(nav.querySelector("[data-slot=series-nav-next]")).toBeNull();
	});

	test("restyles the box, eyebrow, name and current part from its root", () => {
		let nav = mount({
			style: {
				"--ui-series-nav-bg": "rgb(1, 2, 3)",
				"--ui-series-nav-border": "3px dashed rgb(4, 5, 6)",
				"--ui-series-nav-radius": "0px",
				"--ui-series-nav-label-fg": "rgb(7, 8, 9)",
				"--ui-series-nav-title-font-family": "serif",
				"--ui-series-nav-title-font-size": "30px",
				"--ui-series-nav-current-fg": "rgb(10, 11, 12)",
				"--ui-series-nav-current-marker-fg": "rgb(13, 14, 15)",
			},
		});
		let box = getComputedStyle(nav);
		expect(box.backgroundColor).toBe("rgb(1, 2, 3)");
		expect(box.borderTopStyle).toBe("dashed");
		expect(box.borderTopWidth).toBe("3px");
		expect(box.borderTopColor).toBe("rgb(4, 5, 6)");
		expect(box.borderTopLeftRadius).toBe("0px");
		expect(getComputedStyle(nav.querySelector("[data-slot=series-nav-label]")!).color).toBe(
			"rgb(7, 8, 9)",
		);
		let title = getComputedStyle(nav.querySelector("[data-slot=series-nav-title]")!);
		expect(title.fontFamily).toBe("serif");
		expect(title.fontSize).toBe("30px");
		let current = nav.querySelector("[aria-current=page]")!;
		expect(getComputedStyle(current).color).toBe("rgb(10, 11, 12)");
		expect(getComputedStyle(current.previousElementSibling!).color).toBe("rgb(13, 14, 15)");
	});

	test("keeps the rounded, bordered box by default", () => {
		document.documentElement.style.setProperty("--ui-neutral-border", "rgb(200, 200, 200)");
		let box = getComputedStyle(mount());
		expect(box.borderTopWidth).toBe("1px");
		expect(box.borderTopStyle).toBe("solid");
		expect(parseFloat(box.borderTopLeftRadius)).toBeGreaterThan(0);
		document.documentElement.style.removeProperty("--ui-neutral-border");
	});
});

describe("SeriesNav currentLabel", () => {
	test("sets the label after the current part's title, quieter than the title", () => {
		let nav = mount({ currentLabel: "(you are here)" });
		let current = nav.querySelector("[aria-current=page]")!;
		expect(current.textContent).toBe("Merging (you are here)");
		let label = current.querySelector<HTMLElement>("[data-slot=series-nav-current-label]")!;
		expect(Number(getComputedStyle(label).fontWeight)).toBeLessThan(
			Number(getComputedStyle(current).fontWeight),
		);
		expect(nav.querySelectorAll("[data-slot=series-nav-current-label]")).toHaveLength(1);
	});

	test("shows only the title by default", () => {
		let nav = mount();
		expect(nav.querySelector("[aria-current=page]")!.textContent).toBe("Merging");
		expect(nav.querySelector("[data-slot=series-nav-current-label]")).toBeNull();
	});
});

describe("SeriesNav header, next text and type", () => {
	test("draws a caller's header in place of the eyebrow and name, still named by the title", () => {
		let nav = mount({
			header: (
				<p data-region="header">
					Part 2 of 3 in <a href="/series/sync">Sync from scratch</a>
				</p>
			),
		});
		expect(nav.querySelector("[data-slot=series-nav-label]")).toBeNull();
		expect(nav.querySelector("[data-slot=series-nav-title]")).toBeNull();
		expect(nav.querySelector("[data-region=header]")?.textContent).toBe(
			"Part 2 of 3 in Sync from scratch",
		);
		expect(nav.getAttribute("aria-label")).toBe("Sync from scratch");
		expect(nav.hasAttribute("aria-labelledby")).toBe(false);
	});

	test("puts the header in the summary of a collapsible box", () => {
		let nav = mount({ collapsible: true, header: <span data-region="header">Sync</span> });
		expect(nav.querySelector("summary [data-region=header]")).not.toBeNull();
	});

	test("writes the next link from a function given the next part", () => {
		let seen: SeriesNavTypes.NextPart[] = [];
		let nav = mount({
			nextLabel: (next) => {
				seen.push(next);
				return <span data-region="next">Up next, part {next.index + 1}</span>;
			},
		});
		let link = nav.querySelector("[data-slot=series-nav-next]")!;
		expect(link.getAttribute("href")).toBe("/sync-3");
		expect(link.textContent).toBe("Up next, part 3");
		expect(seen.at(-1)).toEqual({ title: "Clocks", href: "/sync-3", index: 2 });
	});

	test("restyles the eyebrow, name weight and part numbers from its root", () => {
		let nav = mount({
			style: {
				"--ui-series-nav-title-font-weight": "300",
				"--ui-series-nav-label-font-family": "monospace",
				"--ui-series-nav-label-text-transform": "none",
				"--ui-series-nav-label-letter-spacing": "4px",
				"--ui-series-nav-number-font-family": "serif",
			},
		});
		let label = getComputedStyle(nav.querySelector("[data-slot=series-nav-label]")!);
		expect(label.fontFamily).toBe("monospace");
		expect(label.textTransform).toBe("none");
		expect(label.letterSpacing).toBe("4px");
		expect(getComputedStyle(nav.querySelector("[data-slot=series-nav-title]")!).fontWeight).toBe(
			"300",
		);
		expect(getComputedStyle(nav.querySelector("[data-slot=series-nav-number]")!).fontFamily).toBe(
			"serif",
		);
	});

	test("keeps a bold name and an upper-case eyebrow by default", () => {
		let nav = mount();
		let label = getComputedStyle(nav.querySelector("[data-slot=series-nav-label]")!);
		expect(label.textTransform).toBe("uppercase");
		expect(parseFloat(label.letterSpacing)).toBeGreaterThan(0);
		expect(getComputedStyle(nav.querySelector("[data-slot=series-nav-title]")!).fontWeight).toBe(
			"700",
		);
	});
});
