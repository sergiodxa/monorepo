/**
 * Renders `PostStream` in a real browser: section headings take the ambient level with the
 * entries' titles one below, each heading sticks to the top of a scrolled viewport while its
 * section is on screen, and entries are ruled apart by hairlines except around a featured one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { PostEntry } from "./post-entry.js";
import { PostStream } from "./post-stream.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** Months and the post titles filed under each, enough to scroll a short viewport. */
const MONTHS = [
	{ id: "2026-11", label: "November 2026", titles: ["One", "Two", "Three", "Four"] },
	{ id: "2026-10", label: "October 2026", titles: ["Five", "Six", "Seven", "Eight"] },
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a sectioned stream inside a 300px-tall scroller and returns the scroller. */
function mountSections(): HTMLElement {
	let scroller = document.createElement("div");
	scroller.style.cssText = "width: 480px; height: 300px; overflow-y: auto;";
	document.body.appendChild(scroller);
	mounted = render(
		<HeadingScope level={2}>
			<PostStream>
				{MONTHS.map((month) => (
					<PostStream.Section heading={month.label} id={month.id}>
						{month.titles.map((title) => (
							<PostEntry>
								<PostEntry.Title href={`/${title}`}>{title}</PostEntry.Title>
								<PostEntry.Lead>A lead long enough to give the entry some height.</PostEntry.Lead>
							</PostEntry>
						))}
					</PostStream.Section>
				))}
			</PostStream>
		</HeadingScope>,
		{ container: scroller },
	);
	return scroller;
}

describe("PostStream", () => {
	test("names each section by its heading, one level above the entries' titles", () => {
		let scroller = mountSections();
		let sections = [...scroller.querySelectorAll("section")];
		expect(sections.map((section) => section.getAttribute("aria-labelledby"))).toEqual([
			"2026-11",
			"2026-10",
		]);
		let heading = document.getElementById("2026-11")!;
		expect(heading.tagName).toBe("H2");
		expect(heading.textContent).toBe("November 2026");
		expect(sections[0]!.querySelector("[data-slot=post-entry-title]")!.tagName).toBe("H3");
	});

	test("gives a section without an id a heading id of its own", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<PostStream>
				<PostStream.Section heading="2025">
					<PostEntry>
						<PostEntry.Title>Entry</PostEntry.Title>
					</PostEntry>
				</PostStream.Section>
			</PostStream>,
			{ container: host },
		);
		let section = host.querySelector("section")!;
		let id = section.getAttribute("aria-labelledby")!;
		expect(id).not.toBe("");
		expect(document.getElementById(id)?.textContent).toBe("2025");
	});

	test("sticks a heading to the top while its section scrolls, then lets the next replace it", () => {
		let scroller = mountSections();
		let [first, second] = [...scroller.querySelectorAll("section")];
		let firstHeading = first!.querySelector("[data-slot=post-stream-heading]")!;
		let secondHeading = second!.querySelector("[data-slot=post-stream-heading]")!;
		let top = () => scroller.getBoundingClientRect().top;

		scroller.scrollTop = 120;
		expect(firstHeading.getBoundingClientRect().top).toBeCloseTo(top(), 0);
		expect(first!.getBoundingClientRect().top).toBeLessThan(top());

		scroller.scrollTop = second!.offsetTop - scroller.offsetTop + 100;
		expect(secondHeading.getBoundingClientRect().top).toBeCloseTo(top(), 0);
		expect(firstHeading.getBoundingClientRect().bottom).toBeLessThanOrEqual(top() + 1);
	});

	test("rules entries apart with hairlines, and none around a featured entry", () => {
		let host = document.createElement("div");
		host.style.width = "480px";
		host.style.setProperty("--ui-neutral-border", "rgb(220, 220, 220)");
		document.body.appendChild(host);
		mounted = render(
			<PostStream>
				<PostEntry>
					<PostEntry.Title>One</PostEntry.Title>
				</PostEntry>
				<PostEntry>
					<PostEntry.Title>Two</PostEntry.Title>
				</PostEntry>
				<PostEntry featured>
					<PostEntry.Title>Three</PostEntry.Title>
				</PostEntry>
				<PostEntry>
					<PostEntry.Title>Four</PostEntry.Title>
				</PostEntry>
			</PostStream>,
			{ container: host },
		);
		let entries = [...host.querySelectorAll("article")];
		let rule = (entry: Element) => getComputedStyle(entry, "::before");
		expect(rule(entries[0]!).content).toBe("none");
		expect(rule(entries[1]!).content).toBe('""');
		expect(rule(entries[1]!).borderTopWidth).toBe("1px");
		expect(rule(entries[2]!).content).toBe("none");
		expect(rule(entries[3]!).content).toBe("none");

		let line = entries[1]!.getBoundingClientRect().top + parseFloat(rule(entries[1]!).top);
		expect(line).toBeGreaterThan(entries[0]!.getBoundingClientRect().bottom);
		expect(line).toBeLessThan(entries[1]!.getBoundingClientRect().top);
	});
});

/** Mounts a one-section stream of two entries, styled from its root, and returns the host. */
function mountStyled(style: Record<string, string>, sectionSlot?: string): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "480px";
	host.style.setProperty("--ui-neutral-border", "rgb(200, 200, 200)");
	document.body.appendChild(host);
	mounted = render(
		<PostStream style={style}>
			<PostStream.Section heading="November 2026" data-slot={sectionSlot}>
				<PostEntry>
					<PostEntry.Title>One</PostEntry.Title>
				</PostEntry>
				<PostEntry>
					<PostEntry.Title>Two</PostEntry.Title>
				</PostEntry>
			</PostStream.Section>
			<PostStream.Section heading="October 2026">
				<PostEntry>
					<PostEntry.Title>Three</PostEntry.Title>
				</PostEntry>
			</PostStream.Section>
		</PostStream>,
		{ container: host },
	);
	return host;
}

/** The second entry's hairline, drawn on its `::before`. */
function hairline(host: HTMLElement): CSSStyleDeclaration {
	let entries = host.querySelector("[data-slot=post-stream-entries]")!;
	return getComputedStyle(entries.children[1]!, "::before");
}

describe("PostStream custom properties", () => {
	test("restyle the section heading from the stream's root", () => {
		let host = mountStyled({
			"--ui-post-stream-heading-font-family": "serif",
			"--ui-post-stream-heading-font-size": "19px",
			"--ui-post-stream-heading-font-weight": "300",
			"--ui-post-stream-heading-letter-spacing": "2px",
			"--ui-post-stream-heading-text-transform": "none",
			"--ui-post-stream-heading-fg": "rgb(1, 2, 3)",
			"--ui-post-stream-heading-bg": "rgb(4, 5, 6)",
			"--ui-post-stream-heading-border-color": "rgb(7, 8, 9)",
		});
		let style = getComputedStyle(host.querySelector("[data-slot=post-stream-heading]")!);
		expect(style.fontFamily).toBe("serif");
		expect(style.fontSize).toBe("19px");
		expect(style.fontWeight).toBe("300");
		expect(style.letterSpacing).toBe("2px");
		expect(style.textTransform).toBe("none");
		expect(style.color).toBe("rgb(1, 2, 3)");
		expect(style.backgroundColor).toBe("rgb(4, 5, 6)");
		expect(style.borderBlockEndColor).toBe("rgb(7, 8, 9)");
	});

	test("keep the heading's default look without them", () => {
		let style = getComputedStyle(mountStyled({}).querySelector("[data-slot=post-stream-heading]")!);
		expect(style.textTransform).toBe("uppercase");
		expect(style.fontSize).toBe("12px");
		expect(style.fontWeight).toBe("600");
	});

	test("restyle the hairline between entries", () => {
		expect(hairline(mountStyled({})).borderTopStyle).toBe("solid");
		mounted?.cleanup();
		document.body.replaceChildren();

		let rule = hairline(
			mountStyled({
				"--ui-post-stream-rule-color": "rgb(1, 2, 3)",
				"--ui-post-stream-rule-style": "dashed",
				"--ui-post-stream-rule-width": "3px",
			}),
		);
		expect(rule.borderTopColor).toBe("rgb(1, 2, 3)");
		expect(rule.borderTopStyle).toBe("dashed");
		expect(rule.borderTopWidth).toBe("3px");
	});

	test("set the space above a section's first entry and between sections", () => {
		let host = mountStyled({
			"--ui-post-stream-entries-padding": "33px",
			"--ui-post-stream-section-gap": "70px",
		});
		let entries = host.querySelector("[data-slot=post-stream-entries]")!;
		expect(getComputedStyle(entries).paddingBlockStart).toBe("33px");
		expect(getComputedStyle(host.querySelector("[data-slot=post-stream]")!).rowGap).toBe("70px");
	});

	test("a caller's data-slot wins on a section and the stream still treats it as one", () => {
		let host = mountStyled({}, "month");
		let section = host.querySelector("section")!;
		expect(section.getAttribute("data-slot")).toBe("month");
		expect(getComputedStyle(section, "::before").content).toBe("none");
		expect(getComputedStyle(host.querySelector("[data-slot=post-stream]")!).rowGap).toBe("48px");
	});
});
