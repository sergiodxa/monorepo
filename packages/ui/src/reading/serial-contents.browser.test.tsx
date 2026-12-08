/**
 * Renders `SerialContents` in a real browser: reading order groups entries into named part
 * sections, published order sorts them into one list with unpublished entries last, entry
 * tones and marks draw, and the order switch marks the order shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { SerialContents } from "./serial-contents.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** One chapter of the fixture serial. */
interface Chapter {
	slug: string;
	title: string;
	part: string;
	published?: string;
	tone?: SerialContents.Tone;
}

/** A serial whose interlude came out last but reads second, and whose last chapter is to come. */
const CHAPTERS: Chapter[] = [
	{ slug: "one", title: "The Low Water", part: "Part One", published: "2026-09-01" },
	{
		slug: "interlude",
		title: "The Ferryman’s Count",
		part: "Part One",
		published: "2026-10-30",
		tone: "aside",
	},
	{ slug: "two", title: "The Sluice", part: "Part Two", published: "2026-09-15" },
	{ slug: "three", title: "High Water", part: "Part Two", tone: "forthcoming" },
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` 480px wide and returns the host. */
function mount(node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "480px";
	host.style.paddingInline = "1rem";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** The fixture drawn in `order`, the second entry marked and the first current. */
function contents(order: SerialContents.Order) {
	return (
		<SerialContents
			items={CHAPTERS}
			order={order}
			publishedOf={(chapter) => chapter.published}
			partOf={(chapter) => chapter.part}
			renderPart={(part) => <SerialContents.Part>{part}</SerialContents.Part>}
		>
			{(chapter, index) => (
				<SerialContents.Entry
					key={chapter.slug}
					tone={chapter.tone}
					marked={chapter.slug === "interlude"}
					current={chapter.slug === "one"}
				>
					<SerialContents.Label>No. {index + 1}</SerialContents.Label>
					{chapter.tone === "forthcoming" ? (
						<SerialContents.Title>{chapter.title}</SerialContents.Title>
					) : (
						<SerialContents.Title href={`/serial/${chapter.slug}`}>
							{chapter.title}
						</SerialContents.Title>
					)}
					<SerialContents.Meta>{chapter.published ?? "soon"}</SerialContents.Meta>
				</SerialContents.Entry>
			)}
		</SerialContents>
	);
}

describe("SerialContents", () => {
	test("groups reading order into sections named by their part headings", () => {
		let host = mount(contents("reading"));
		let sections = [...host.querySelectorAll("section")];
		expect(sections).toHaveLength(2);
		let first = sections[0]!;
		let heading = document.getElementById(first.getAttribute("aria-labelledby")!)!;
		expect(heading.tagName).toBe("H3");
		expect(heading.textContent).toBe("Part One");
		expect(
			[...first.querySelectorAll("[data-slot=serial-contents-title]")].map((t) => t.textContent),
		).toEqual(["The Low Water", "The Ferryman’s Count"]);
	});

	test("sorts published order into one list, unpublished last, counting from its own order", () => {
		let host = mount(contents("published"));
		expect(host.querySelectorAll("section")).toHaveLength(0);
		expect(host.querySelectorAll("ol")).toHaveLength(1);
		let titles = [...host.querySelectorAll("[data-slot=serial-contents-title]")].map(
			(title) => title.textContent,
		);
		expect(titles).toEqual(["The Low Water", "The Sluice", "The Ferryman’s Count", "High Water"]);
		expect(host.querySelector("[data-slot=serial-contents]")?.getAttribute("data-order")).toBe(
			"published",
		);
		expect(host.querySelectorAll("[data-slot=serial-contents-label]")[2]?.textContent).toBe(
			"No. 3",
		);
	});

	test("draws tones, the mark and the current entry", () => {
		let host = mount(contents("reading"));
		let entries = [...host.querySelectorAll<HTMLElement>("[data-slot=serial-contents-entry]")];
		let [first, aside, , forthcoming] = entries;
		expect(first!.querySelector("a")?.getAttribute("aria-current")).toBe("page");
		expect(getComputedStyle(aside!).paddingInlineStart).toBe("20px");
		expect(getComputedStyle(aside!.querySelector("a")!).fontStyle).toBe("italic");
		expect(getComputedStyle(aside!, "::before").inlineSize).toBe("3px");
		expect(getComputedStyle(first!, "::before").content).toBe("none");
		expect(getComputedStyle(forthcoming!).opacity).toBe("0.72");
		expect(forthcoming!.querySelector("[data-slot=serial-contents-title]")?.tagName).toBe("SPAN");
	});

	test("sets the meta at the line's end beside the label and title", () => {
		let host = mount(contents("reading"));
		let entry = host.querySelector<HTMLElement>("[data-slot=serial-contents-entry]")!;
		let title = entry.querySelector("[data-slot=serial-contents-title]")!.getBoundingClientRect();
		let meta = entry.querySelector("[data-slot=serial-contents-meta]")!.getBoundingClientRect();
		expect(meta.left).toBeGreaterThan(title.left);
		expect(Math.round(meta.right)).toBe(Math.round(entry.getBoundingClientRect().right));
	});

	test("marks the order shown in the switch", () => {
		let host = mount(
			<SerialContents.OrderSwitch order="published" aria-label="Order">
				<SerialContents.OrderLink value="reading" href="/serial">
					Reading order
				</SerialContents.OrderLink>
				<SerialContents.OrderLink value="published" href="/serial?order=published">
					Order of publication
				</SerialContents.OrderLink>
			</SerialContents.OrderSwitch>,
		);
		let links = [...host.querySelectorAll("a")];
		expect(links.map((link) => link.getAttribute("aria-current"))).toEqual([null, "page"]);
		expect(getComputedStyle(links[1]!).textDecorationLine).toBe("underline");
		expect(getComputedStyle(links[0]!).textDecorationLine).toBe("none");
	});
});
