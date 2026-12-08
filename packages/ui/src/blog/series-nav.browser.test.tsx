/**
 * Renders `SeriesNav` in a real browser: the landmark is named by the series, the eyebrow
 * counts the current part, the current part is marked and unlinked, the next part is linked,
 * and the disclosure starts open inside a native `<details>`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { SeriesNav } from "./series-nav.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** Three parts in reading order. */
const PARTS = [
	{ title: "The change log", href: "/sync-1" },
	{ title: "Merging", href: "/sync-2" },
	{ title: "Clocks", href: "/sync-3" },
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

namespace Series {
	export interface Props extends SeriesNav.Props {
		/** The part being read, counted from one. */
		at?: number;
		href?: string;
		collapsible?: boolean;
		currentLabel?: string;
		last?: string;
	}
}

/** The box composed from its parts the way a post writes it. */
function Series(handle: Handle<Series.Props>) {
	return () => {
		let { at = 2, href, collapsible = false, currentLabel, last, ...rest } = handle.props;
		let next = PARTS[at];
		let header = (
			<SeriesNav.Header>
				<SeriesNav.Label>
					Series · <SeriesNav.Progress />
				</SeriesNav.Label>
				<SeriesNav.Title href={href}>Sync from scratch</SeriesNav.Title>
			</SeriesNav.Header>
		);
		let parts = (
			<SeriesNav.Parts>
				{PARTS.map((part, index) => (
					<SeriesNav.Part href={part.href} current={index + 1 === at}>
						{part.title}
						{index + 1 === at && currentLabel !== undefined ? (
							<>
								{" "}
								<SeriesNav.CurrentLabel>{currentLabel}</SeriesNav.CurrentLabel>
							</>
						) : null}
					</SeriesNav.Part>
				))}
			</SeriesNav.Parts>
		);
		return (
			<SeriesNav current={at} total={PARTS.length} {...rest}>
				{collapsible ? (
					<SeriesNav.Disclosure>
						<SeriesNav.Summary>{header}</SeriesNav.Summary>
						{parts}
					</SeriesNav.Disclosure>
				) : (
					<>
						{header}
						{parts}
					</>
				)}
				{next === undefined ? null : (
					<SeriesNav.Next href={next.href}>
						Next: {next.title} <span aria-hidden="true">→</span>
					</SeriesNav.Next>
				)}
				{next === undefined && last !== undefined ? <SeriesNav.Last>{last}</SeriesNav.Last> : null}
			</SeriesNav>
		);
	};
}

/** Mounts `node` 360px wide and returns its `<nav>`. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "360px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("nav")!;
}

describe("SeriesNav", () => {
	test("names the landmark by the series and counts the current part", () => {
		let nav = mount(<Series href="/series/sync" />);
		let titleId = nav.getAttribute("aria-labelledby")!;
		expect(document.getElementById(titleId)?.textContent).toBe("Sync from scratch");
		expect(nav.querySelector("[data-slot=series-nav-label]")?.textContent).toBe(
			"Series · Part 2 of 3",
		);
		expect(nav.querySelector<HTMLAnchorElement>("[data-slot=series-nav-title] a")?.href).toMatch(
			/\/series\/sync$/,
		);
	});

	test("names the landmark by aria-label when given one", () => {
		let nav = mount(
			<SeriesNav aria-label="Sync from scratch">
				<SeriesNav.Parts>
					<SeriesNav.Part href="/a">A</SeriesNav.Part>
				</SeriesNav.Parts>
			</SeriesNav>,
		);
		expect(nav.getAttribute("aria-label")).toBe("Sync from scratch");
		expect(nav.hasAttribute("aria-labelledby")).toBe(false);
	});

	test("marks the current part unlinked and links every other part in order", () => {
		let nav = mount(<Series />);
		let items = [...nav.querySelectorAll("ol > li")];
		expect(items.map((item) => item.textContent)).toEqual(["The change log", "Merging", "Clocks"]);
		expect(getComputedStyle(nav.querySelector("ol")!).listStyleType).toBe("decimal");
		let current = nav.querySelector("[aria-current=page]")!;
		expect(current.tagName).toBe("SPAN");
		expect(current.textContent).toBe("Merging");
		expect([...nav.querySelectorAll("ol a")].map((link) => link.getAttribute("href"))).toEqual([
			"/sync-1",
			"/sync-3",
		]);
	});

	test("links the next part", () => {
		let next = mount(<Series />).querySelector("[data-slot=series-nav-next]")!;
		expect(next.getAttribute("href")).toBe("/sync-3");
		expect(next.textContent).toBe("Next: Clocks →");
	});

	test("writes the progress from a function given the part and total", () => {
		let nav = mount(
			<SeriesNav current={2} total={3}>
				<SeriesNav.Label>
					Serie ·{" "}
					<SeriesNav.Progress>{(part, total) => `Parte ${part} de ${total}`}</SeriesNav.Progress>
				</SeriesNav.Label>
			</SeriesNav>,
		);
		expect(nav.querySelector("[data-slot=series-nav-label]")?.textContent).toBe(
			"Serie · Parte 2 de 3",
		);
	});

	test("draws no progress until the box knows where the reader is", () => {
		let nav = mount(
			<SeriesNav>
				<SeriesNav.Label>
					<SeriesNav.Progress />
				</SeriesNav.Label>
			</SeriesNav>,
		);
		expect(nav.querySelector("[data-slot=series-nav-progress]")).toBeNull();
	});

	test("folds the parts into a details element that starts open", () => {
		let nav = mount(<Series collapsible />);
		let details = nav.querySelector("details")!;
		expect(details.open).toBe(true);
		expect(details.querySelector("summary [data-slot=series-nav-title]")).not.toBeNull();
		let list = details.querySelector("ol")!;
		expect(list.checkVisibility()).toBe(true);
		details.open = false;
		expect(list.checkVisibility()).toBe(false);
	});
});

describe("SeriesNav parts and type", () => {
	test("shows a closing line on the last part", () => {
		let nav = mount(<Series at={3} last="The end of the series" />);
		expect(nav.querySelector("[data-slot=series-nav-next]")).toBeNull();
		expect(nav.querySelector("[data-slot=series-nav-last]")?.textContent).toBe(
			"The end of the series",
		);
	});

	test("sets a current label after the current part's title, quieter than the title", () => {
		let nav = mount(<Series currentLabel="(you are here)" />);
		let current = nav.querySelector("[aria-current=page]")!;
		expect(current.textContent).toBe("Merging (you are here)");
		let label = current.querySelector<HTMLElement>("[data-slot=series-nav-current-label]")!;
		expect(Number(getComputedStyle(label).fontWeight)).toBeLessThan(
			Number(getComputedStyle(current).fontWeight),
		);
	});

	test("restyles the box, eyebrow, name and current part from its root", () => {
		let nav = mount(
			<Series
				style={{
					"--ui-series-nav-bg": "rgb(1, 2, 3)",
					"--ui-series-nav-border": "3px dashed rgb(4, 5, 6)",
					"--ui-series-nav-radius": "0px",
					"--ui-series-nav-label-fg": "rgb(7, 8, 9)",
					"--ui-series-nav-title-font-family": "serif",
					"--ui-series-nav-title-font-size": "30px",
					"--ui-series-nav-current-fg": "rgb(10, 11, 12)",
					"--ui-series-nav-current-marker-fg": "rgb(13, 14, 15)",
				}}
			/>,
		);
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
		expect(getComputedStyle(current.parentElement!, "::marker").color).toBe("rgb(13, 14, 15)");
	});

	test("keeps the rounded, bordered box by default", () => {
		document.documentElement.style.setProperty("--ui-neutral-border", "rgb(200, 200, 200)");
		let box = getComputedStyle(mount(<Series />));
		expect(box.borderTopWidth).toBe("1px");
		expect(box.borderTopStyle).toBe("solid");
		expect(parseFloat(box.borderTopLeftRadius)).toBeGreaterThan(0);
		document.documentElement.style.removeProperty("--ui-neutral-border");
	});

	test("restyles the eyebrow, name weight and part numbers from its root", () => {
		let nav = mount(
			<Series
				style={{
					"--ui-series-nav-title-font-weight": "300",
					"--ui-series-nav-label-font-family": "monospace",
					"--ui-series-nav-label-text-transform": "none",
					"--ui-series-nav-label-letter-spacing": "4px",
					"--ui-series-nav-number-font-family": "serif",
				}}
			/>,
		);
		let label = getComputedStyle(nav.querySelector("[data-slot=series-nav-label]")!);
		expect(label.fontFamily).toBe("monospace");
		expect(label.textTransform).toBe("none");
		expect(label.letterSpacing).toBe("4px");
		expect(getComputedStyle(nav.querySelector("[data-slot=series-nav-title]")!).fontWeight).toBe(
			"300",
		);
		expect(getComputedStyle(nav.querySelector("li")!, "::marker").fontFamily).toBe("serif");
	});

	test("keeps a bold name and an upper-case eyebrow by default", () => {
		let nav = mount(<Series />);
		let label = getComputedStyle(nav.querySelector("[data-slot=series-nav-label]")!);
		expect(label.textTransform).toBe("uppercase");
		expect(parseFloat(label.letterSpacing)).toBeGreaterThan(0);
		expect(getComputedStyle(nav.querySelector("[data-slot=series-nav-title]")!).fontWeight).toBe(
			"700",
		);
	});
});
