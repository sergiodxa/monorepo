/**
 * Renders `PostEntry` in a real browser at a phone's and a desk's column width: `stack` keeps
 * the kind above the title, `margin` moves it into a gutter once the entry is wide, `row`
 * sets kind, title and meta on one line, and a featured entry sits on a tinted surface.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { HeadingScope } from "../components/heading-scope.js";

import { GrowthStage } from "./growth-stage.js";
import { LinkHost } from "./link-host.js";
import { PostEntry } from "./post-entry.js";
import { TagList } from "./tag-list.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** A phone's column and a desk's, either side of the width the layouts change at. */
const NARROW = 320;
const WIDE = 720;

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/**
 * Gives the brand tokens a featured entry paints with concrete colours, standing in for the
 * palette an app defines.
 */
function paintTokens(host: HTMLElement) {
	host.style.setProperty("--ui-brand-bg-tint", "rgb(240, 245, 255)");
	host.style.setProperty("--ui-brand-border", "rgb(180, 200, 240)");
	host.style.setProperty("--ui-brand-bg-solid", "rgb(40, 90, 200)");
}

/** Every part of an entry's rectangle, by slot. */
interface Parts {
	entry: DOMRect;
	kind: DOMRect;
	title: DOMRect;
	lead: DOMRect;
	meta: DOMRect;
}

/** Mounts a full entry `width` pixels wide and measures its parts. */
function mount(width: number, props: PostEntry.Props = {}): { article: HTMLElement; parts: Parts } {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	paintTokens(host);
	document.body.appendChild(host);
	mounted = render(
		<HeadingScope level={2}>
			<PostEntry {...props}>
				<PostEntry.Kind>
					<PostEntry.KindLink href="/?type=notes">Note</PostEntry.KindLink>
				</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href="/notes/cache-keys">Cache keys</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Lead>Why a key's shape outlives the code that wrote it.</PostEntry.Lead>
				<PostEntry.Meta>
					<time datetime="2026-11-12">Nov 12</time>
					<span>4 min</span>
				</PostEntry.Meta>
			</PostEntry>
		</HeadingScope>,
		{ container: host },
	);
	let article = host.querySelector("article")!;
	let rect = (slot: string) =>
		article.querySelector(`[data-slot=post-entry-${slot}]`)!.getBoundingClientRect();
	return {
		article,
		parts: {
			entry: article.getBoundingClientRect(),
			kind: rect("kind"),
			title: rect("title"),
			lead: rect("lead"),
			meta: rect("meta"),
		},
	};
}

/** Resets the document between two mounts in one test. */
function unmount() {
	mounted?.cleanup();
	document.body.replaceChildren();
}

describe("PostEntry", () => {
	test("renders an article whose title follows the ambient heading level and links", () => {
		let { article } = mount(WIDE);
		let title = article.querySelector("[data-slot=post-entry-title]")!;
		expect(title.tagName).toBe("H2");
		expect(title.querySelector("a")?.getAttribute("href")).toBe("/notes/cache-keys");
		expect(article.querySelector("[data-slot=post-entry-kind] a")?.getAttribute("href")).toBe(
			"/?type=notes",
		);
	});

	test("stack keeps the kind above the title at any width", () => {
		for (let width of [NARROW, WIDE]) {
			let { parts } = mount(width);
			expect(parts.kind.bottom).toBeLessThanOrEqual(parts.title.top);
			expect(parts.title.left).toBe(parts.kind.left);
			unmount();
		}
	});

	test("margin moves the kind into a gutter only once the entry is wide", () => {
		let narrow = mount(NARROW, { layout: "margin" }).parts;
		expect(narrow.kind.bottom).toBeLessThanOrEqual(narrow.title.top);
		unmount();

		let wide = mount(WIDE, { layout: "margin" }).parts;
		expect(wide.kind.right).toBeLessThan(wide.title.left);
		expect(wide.kind.top).toBeLessThan(wide.title.bottom);
		expect(wide.lead.left).toBe(wide.title.left);
		expect(wide.meta.left).toBe(wide.title.left);
	});

	test("row sets kind, title and meta on one line when wide, meta at the end", () => {
		let { parts } = mount(WIDE, { layout: "row" });
		let middle = (rect: DOMRect) => rect.top + rect.height / 2;
		expect(Math.abs(middle(parts.kind) - middle(parts.title))).toBeLessThan(8);
		expect(Math.abs(middle(parts.meta) - middle(parts.title))).toBeLessThan(8);
		expect(parts.meta.right).toBeCloseTo(parts.entry.right, 0);
		expect(parts.lead.top).toBeGreaterThanOrEqual(parts.title.bottom);
		expect(parts.lead.left).toBe(parts.title.left);
	});

	test("row keeps the kind's column on a phone and drops the meta under the title", () => {
		let { parts } = mount(NARROW, { layout: "row" });
		expect(parts.kind.right).toBeLessThan(parts.title.left);
		expect(parts.meta.top).toBeGreaterThanOrEqual(parts.title.bottom);
		expect(parts.meta.left).toBe(parts.title.left);
	});

	test("featured sits on a tinted surface with a larger title", () => {
		let plain = mount(WIDE);
		let plainSize = parseFloat(
			getComputedStyle(plain.article.querySelector("[data-slot=post-entry-title]")!).fontSize,
		);
		expect(getComputedStyle(plain.article).backgroundColor).toBe("rgba(0, 0, 0, 0)");
		unmount();

		let featured = mount(WIDE, { featured: true });
		expect(featured.article.hasAttribute("data-featured")).toBe(true);
		let style = getComputedStyle(featured.article);
		expect(style.backgroundColor).toBe("rgb(240, 245, 255)");
		expect(parseFloat(style.borderInlineStartWidth)).toBe(4);
		let featuredSize = parseFloat(
			getComputedStyle(featured.article.querySelector("[data-slot=post-entry-title]")!).fontSize,
		);
		expect(featuredSize).toBeGreaterThan(plainSize);
		expect(featured.parts.title.left).toBeGreaterThan(featured.parts.entry.left + 16);
	});

	test("meta separates every item after the first with a middot", () => {
		let { article } = mount(WIDE);
		let items = [...article.querySelector("[data-slot=post-entry-meta]")!.children];
		expect(getComputedStyle(items[0]!, "::before").content).toBe("none");
		expect(getComputedStyle(items[1]!, "::before").content).toBe('"·"');
	});

	test("shows a body in full and leaves an unlinked title as text", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<PostEntry>
				<PostEntry.Title>A short note</PostEntry.Title>
				<PostEntry.Body>
					<p>First paragraph.</p>
					<p>Second paragraph.</p>
				</PostEntry.Body>
			</PostEntry>,
			{ container: host },
		);
		expect(host.querySelector("[data-slot=post-entry-title] a")).toBeNull();
		expect(host.querySelectorAll("[data-slot=post-entry-body] p").length).toBe(2);
	});

	test("sets anything beside the title link inside the heading and outside the link", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<PostEntry>
				<PostEntry.Title>
					<PostEntry.TitleLink href="https://example.com/rfc" rel="noreferrer">
						An RFC
					</PostEntry.TitleLink>{" "}
					<span>example.com</span>
				</PostEntry.Title>
			</PostEntry>,
			{ container: host },
		);
		let title = host.querySelector("[data-slot=post-entry-title]")!;
		let link = title.querySelector("a")!;
		expect(link.textContent).toBe("An RFC");
		expect(link.getAttribute("rel")).toBe("noreferrer");
		expect(link.getAttribute("data-slot")).toBe("post-entry-title-link");
		expect(title.textContent).toBe("An RFC example.com");
	});
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mountProbe(node: Parameters<typeof render>[0], width = WIDE): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	paintTokens(host);
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** One custom property, the part that reads it, and the computed style it sets. */
interface Probe {
	name: string;
	value: string;
	slot: string;
	property: keyof CSSStyleDeclaration;
	expected: string;
}

/** Every inner decision a caller restyles from the entry's root. */
const PROBES: Probe[] = [
	{
		name: "--ui-post-entry-gap",
		value: "21px",
		slot: "parts",
		property: "rowGap",
		expected: "21px",
	},
	{
		name: "--ui-post-entry-kind-fg",
		value: "rgb(1, 2, 3)",
		slot: "kind",
		property: "color",
		expected: "rgb(1, 2, 3)",
	},
	{
		name: "--ui-post-entry-kind-font-family",
		value: "monospace",
		slot: "kind",
		property: "fontFamily",
		expected: "monospace",
	},
	{
		name: "--ui-post-entry-kind-font-size",
		value: "17px",
		slot: "kind",
		property: "fontSize",
		expected: "17px",
	},
	{
		name: "--ui-post-entry-kind-font-weight",
		value: "300",
		slot: "kind",
		property: "fontWeight",
		expected: "300",
	},
	{
		name: "--ui-post-entry-kind-letter-spacing",
		value: "3px",
		slot: "kind",
		property: "letterSpacing",
		expected: "3px",
	},
	{
		name: "--ui-post-entry-kind-text-transform",
		value: "lowercase",
		slot: "kind",
		property: "textTransform",
		expected: "lowercase",
	},
	{
		name: "--ui-post-entry-title-font-family",
		value: "serif",
		slot: "title",
		property: "fontFamily",
		expected: "serif",
	},
	{
		name: "--ui-post-entry-title-font-weight",
		value: "800",
		slot: "title",
		property: "fontWeight",
		expected: "800",
	},
	{
		name: "--ui-post-entry-title-fg",
		value: "rgb(12, 13, 14)",
		slot: "title",
		property: "color",
		expected: "rgb(12, 13, 14)",
	},
	{
		name: "--ui-post-entry-lead-fg",
		value: "rgb(15, 16, 17)",
		slot: "lead",
		property: "color",
		expected: "rgb(15, 16, 17)",
	},
	{
		name: "--ui-post-entry-meta-fg",
		value: "rgb(4, 5, 6)",
		slot: "meta",
		property: "color",
		expected: "rgb(4, 5, 6)",
	},
	{
		name: "--ui-post-entry-meta-font-family",
		value: "monospace",
		slot: "meta",
		property: "fontFamily",
		expected: "monospace",
	},
	{
		name: "--ui-post-entry-meta-font-size",
		value: "11px",
		slot: "meta",
		property: "fontSize",
		expected: "11px",
	},
	{
		name: "--ui-post-entry-date-fg",
		value: "rgb(7, 8, 9)",
		slot: "date",
		property: "color",
		expected: "rgb(7, 8, 9)",
	},
	{
		name: "--ui-post-entry-date-font-family",
		value: "monospace",
		slot: "date",
		property: "fontFamily",
		expected: "monospace",
	},
	{
		name: "--ui-post-entry-date-font-size",
		value: "13px",
		slot: "date",
		property: "fontSize",
		expected: "13px",
	},
];

/** A full entry with a date, styled from its root by `style`. */
function probeEntry(style: Record<string, string>, layout: PostEntry.Layout = "stack") {
	return (
		<PostEntry layout={layout} style={style}>
			<PostEntry.Date date="2026-11-12" />
			<PostEntry.Kind>Note</PostEntry.Kind>
			<PostEntry.Title>
				<PostEntry.TitleLink href="/notes/cache-keys">Cache keys</PostEntry.TitleLink>
			</PostEntry.Title>
			<PostEntry.Lead>Why a key's shape outlives the code.</PostEntry.Lead>
			<PostEntry.Meta>
				<span>4 min</span>
				<span>Nov 12</span>
			</PostEntry.Meta>
		</PostEntry>
	);
}

describe("PostEntry custom properties", () => {
	test.each(PROBES)("$name set on the entry restyles its $slot", (probe) => {
		let host = mountProbe(probeEntry({}));
		let part = host.querySelector<HTMLElement>(`[data-slot=post-entry-${probe.slot}]`)!;
		let before = getComputedStyle(part)[probe.property];
		unmount();

		host = mountProbe(probeEntry({ [probe.name]: probe.value }));
		part = host.querySelector<HTMLElement>(`[data-slot=post-entry-${probe.slot}]`)!;
		expect(getComputedStyle(part)[probe.property]).toBe(probe.expected);
		expect(before).not.toBe(probe.expected);
	});

	test("the meta row's middot follows its colour", () => {
		let host = mountProbe(probeEntry({ "--ui-post-entry-meta-fg": "rgb(4, 5, 6)" }));
		let second = host.querySelector("[data-slot=post-entry-meta]")!.children[1]!;
		expect(getComputedStyle(second, "::before").color).toBe("rgb(4, 5, 6)");
	});

	test("restyles the featured surface, border and edge", () => {
		let host = mountProbe(
			<PostEntry
				featured
				style={{
					"--ui-post-entry-featured-bg": "rgb(10, 20, 30)",
					"--ui-post-entry-featured-border-color": "rgb(40, 50, 60)",
					"--ui-post-entry-featured-edge-color": "rgb(70, 80, 90)",
				}}
			>
				<PostEntry.Title>Pinned</PostEntry.Title>
			</PostEntry>,
		);
		let style = getComputedStyle(host.querySelector("article")!);
		expect(style.backgroundColor).toBe("rgb(10, 20, 30)");
		expect(style.borderBlockStartColor).toBe("rgb(40, 50, 60)");
		expect(style.borderInlineStartColor).toBe("rgb(70, 80, 90)");
	});

	test("a featured entry keeps the brand surface by default", () => {
		let host = mountProbe(
			<PostEntry featured>
				<PostEntry.Title>Pinned</PostEntry.Title>
			</PostEntry>,
		);
		let style = getComputedStyle(host.querySelector("article")!);
		expect(style.borderBlockStartColor).toBe("rgb(180, 200, 240)");
		expect(style.borderInlineStartColor).toBe("rgb(40, 90, 200)");
		expect(style.borderInlineStartWidth).toBe("4px");
	});

	test("sets the featured edge's width from the entry", () => {
		let host = mountProbe(
			<PostEntry featured style={{ "--ui-post-entry-featured-edge-width": "9px" }}>
				<PostEntry.Title>Pinned</PostEntry.Title>
			</PostEntry>,
		);
		expect(getComputedStyle(host.querySelector("article")!).borderInlineStartWidth).toBe("9px");
	});

	test("recolours the title link and its underline under the pointer", async () => {
		let host = mountProbe(
			<PostEntry
				style={{
					"--ui-post-entry-title-hover-fg": "rgb(11, 22, 33)",
					"--ui-post-entry-title-hover-decoration-color": "rgb(44, 55, 66)",
				}}
			>
				<PostEntry.Title>
					<PostEntry.TitleLink href="/pinned">Pinned</PostEntry.TitleLink>
				</PostEntry.Title>
			</PostEntry>,
		);
		let link = host.querySelector<HTMLElement>("[data-slot=post-entry-title] a")!;
		await userEvent.hover(link);
		let style = getComputedStyle(link);
		expect(style.color).toBe("rgb(11, 22, 33)");
		expect(style.textDecorationColor).toBe("rgb(44, 55, 66)");
		expect(style.textDecorationLine).toBe("underline");
	});

	test("underlines a hovered title in the brand colour by default", async () => {
		let host = mountProbe(
			<PostEntry>
				<PostEntry.Title>
					<PostEntry.TitleLink href="/pinned">Pinned</PostEntry.TitleLink>
				</PostEntry.Title>
			</PostEntry>,
		);
		host.style.setProperty("--ui-brand-fg", "rgb(1, 99, 2)");
		let link = host.querySelector<HTMLElement>("[data-slot=post-entry-title] a")!;
		await userEvent.hover(link);
		let style = getComputedStyle(link);
		expect(style.color).toBe("rgb(1, 99, 2)");
		expect(style.textDecorationColor).toBe("rgb(1, 99, 2)");
	});
});

describe("PostEntry intrinsic size", () => {
	/** Mounts `node` in a shrink-to-fit grid track, as a strip of cards sized by their content. */
	function mountInAutoTrack(layout: PostEntry.Layout): HTMLElement {
		let host = document.createElement("div");
		host.style.display = "grid";
		host.style.gridTemplateColumns = "auto";
		host.style.justifyContent = "start";
		document.body.appendChild(host);
		mounted = render(
			<PostEntry layout={layout}>
				<PostEntry.Title>A term worth knowing</PostEntry.Title>
				<PostEntry.Lead>One line that explains it.</PostEntry.Lead>
			</PostEntry>,
			{ container: host },
		);
		return host.querySelector("article")!;
	}

	test("a stack entry sizes from its content in a shrink-to-fit parent", () => {
		let article = mountInAutoTrack("stack");
		let title = article.querySelector<HTMLElement>("[data-slot=post-entry-title]")!;
		let lineHeight = parseFloat(getComputedStyle(title).lineHeight);

		expect(getComputedStyle(article).containerType).toBe("normal");
		expect(article.getBoundingClientRect().width).toBeGreaterThan(100);
		expect(title.getBoundingClientRect().height).toBeLessThan(lineHeight * 1.5);
	});

	test("margin and row entries stay size containers for their layouts", () => {
		expect(getComputedStyle(mountInAutoTrack("margin")).containerType).toBe("inline-size");
		unmount();
		expect(getComputedStyle(mountInAutoTrack("row")).containerType).toBe("inline-size");
	});
});

describe("PostEntry.Date", () => {
	test("renders the day as a time in UTC, in the locale and format given", () => {
		let host = mountProbe(
			<PostEntry>
				<PostEntry.Date date="2026-11-01" />
				<PostEntry.Date
					date="2026-11-01"
					locale="es-ES"
					format={{ month: "long", day: "numeric" }}
				/>
				<PostEntry.Date date="2026-11-01">Yesterday</PostEntry.Date>
			</PostEntry>,
		);
		let times = [...host.querySelectorAll("time")];
		expect(times.map((time) => time.getAttribute("datetime"))).toEqual([
			"2026-11-01",
			"2026-11-01",
			"2026-11-01",
		]);
		expect(times.map((time) => time.textContent)).toEqual([
			"Nov 1, 2026",
			"1 de noviembre",
			"Yesterday",
		]);
	});

	test("takes a column of its own before the kind in a wide row", () => {
		let host = mountProbe(probeEntry({}, "row"));
		let rect = (slot: string) =>
			host.querySelector(`[data-slot=post-entry-${slot}]`)!.getBoundingClientRect();
		let date = rect("date");
		let kind = rect("kind");
		let title = rect("title");
		let meta = rect("meta");
		expect(date.right).toBeLessThan(kind.left);
		expect(kind.right).toBeLessThan(title.left);
		expect(title.right).toBeLessThanOrEqual(meta.left);
		expect(Math.abs(date.top - title.top)).toBeLessThan(8);
		expect(rect("parts").left).toBe(date.left);
	});

	test("takes the kind's place in a wide row without a kind", () => {
		let host = mountProbe(
			<PostEntry layout="row">
				<PostEntry.Date date="2026-11-12" />
				<PostEntry.Title>
					<PostEntry.TitleLink href="/a">A title</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Meta>
					<span>4 min</span>
				</PostEntry.Meta>
			</PostEntry>,
		);
		let rect = (slot: string) =>
			host.querySelector(`[data-slot=post-entry-${slot}]`)!.getBoundingClientRect();
		expect(rect("date").right).toBeLessThan(rect("title").left);
		expect(rect("meta").right).toBeCloseTo(rect("parts").right, 0);
	});

	test("sits under the kind in the gutter of a row on a phone", () => {
		let host = mountProbe(probeEntry({}, "row"), NARROW);
		let rect = (slot: string) =>
			host.querySelector(`[data-slot=post-entry-${slot}]`)!.getBoundingClientRect();
		expect(rect("date").top).toBeGreaterThanOrEqual(rect("kind").bottom);
		expect(rect("date").left).toBe(rect("kind").left);
		expect(rect("kind").right).toBeLessThan(rect("title").left);
	});

	test("follows --ui-post-entry-date-width in a wide row", () => {
		let host = mountProbe(probeEntry({ "--ui-post-entry-date-width": "200px" }, "row"));
		let date = host.querySelector("[data-slot=post-entry-date]")!.getBoundingClientRect();
		let kind = host.querySelector("[data-slot=post-entry-kind]")!.getBoundingClientRect();
		expect(kind.left - date.left).toBeGreaterThanOrEqual(200);
	});
});

describe("PostEntry.Date order", () => {
	/** A `row` entry whose date is written after the title, with or without a kind. */
	function dateInMeta(kind: boolean) {
		return (
			<PostEntry layout="row">
				{kind ? <PostEntry.Kind>Note</PostEntry.Kind> : null}
				<PostEntry.Title>
					<PostEntry.TitleLink href="/a">A title</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Lead>One line that explains it.</PostEntry.Lead>
				<PostEntry.Date date="2026-11-12" />
				<PostEntry.Meta>
					<span>4 min</span>
				</PostEntry.Meta>
			</PostEntry>
		);
	}

	/** The rectangle of the part in `slot` inside `host`. */
	function rectOf(host: HTMLElement, slot: string) {
		return host.querySelector(`[data-slot=post-entry-${slot}]`)!.getBoundingClientRect();
	}

	test("a date after the title opens the meta line in the text column on a phone", () => {
		let host = mountProbe(dateInMeta(true), NARROW);
		let date = rectOf(host, "date");
		let meta = rectOf(host, "meta");
		expect(date.left).toBe(rectOf(host, "title").left);
		expect(date.top).toBeGreaterThanOrEqual(rectOf(host, "lead").bottom);
		expect(Math.abs(date.top - meta.top)).toBeLessThan(4);
		expect(date.right).toBeLessThan(meta.left);
		let time = host.querySelector("time")!;
		expect(getComputedStyle(time, "::after").content).toBe('"·"');
	});

	test("a date after the title opens the meta line of an entry without a kind", () => {
		let host = mountProbe(dateInMeta(false), NARROW);
		let date = rectOf(host, "date");
		expect(date.left).toBe(rectOf(host, "parts").left);
		expect(date.left).toBe(rectOf(host, "title").left);
		expect(Math.abs(date.top - rectOf(host, "meta").top)).toBeLessThan(4);
	});

	test("a date after the title keeps the date's own column in a wide row", () => {
		let host = mountProbe(dateInMeta(true));
		expect(rectOf(host, "date").right).toBeLessThan(rectOf(host, "kind").left);
		expect(Math.abs(rectOf(host, "date").top - rectOf(host, "title").top)).toBeLessThan(8);
	});

	test("a date before the title sits under the kind on a phone", () => {
		let host = mountProbe(probeEntry({}, "row"), NARROW);
		expect(rectOf(host, "date").left).toBe(rectOf(host, "kind").left);
		expect(getComputedStyle(host.querySelector("time")!, "::after").content).toBe("none");
	});
});

describe("PostEntry.TitleLink", () => {
	test("sets native aria, data and rel attributes on the title's link", () => {
		let host = mountProbe(
			<PostEntry>
				<PostEntry.Title>
					<PostEntry.TitleLink href="/a" aria-current="page" data-row="a" rel="bookmark">
						A title
					</PostEntry.TitleLink>
				</PostEntry.Title>
			</PostEntry>,
		);
		let link = host.querySelector("[data-slot=post-entry-title] a")!;
		expect(link.getAttribute("aria-current")).toBe("page");
		expect(link.getAttribute("data-row")).toBe("a");
		expect(link.getAttribute("rel")).toBe("bookmark");
		expect(link.getAttribute("href")).toBe("/a");
	});
});

describe("PostEntry.KindLink", () => {
	test("links the kind in the kind's colour", () => {
		let host = mountProbe(
			<PostEntry style={{ "--ui-post-entry-kind-fg": "rgb(3, 2, 1)" }}>
				<PostEntry.Kind>
					<PostEntry.KindLink href="/?type=notes" aria-label="Every note">
						Note
					</PostEntry.KindLink>
				</PostEntry.Kind>
			</PostEntry>,
		);
		let link = host.querySelector<HTMLElement>("[data-slot=post-entry-kind-link]")!;
		expect(link.getAttribute("href")).toBe("/?type=notes");
		expect(link.getAttribute("aria-label")).toBe("Every note");
		expect(getComputedStyle(link).color).toBe("rgb(3, 2, 1)");
	});
});

describe("PostEntry data-slot", () => {
	test("a caller's data-slot wins on the entry and its parts, and the layout holds", () => {
		let host = mountProbe(
			<PostEntry layout="row" data-slot="index-row">
				<PostEntry.Kind data-slot="index-kind">Note</PostEntry.Kind>
				<PostEntry.Title data-slot="index-title">
					<PostEntry.TitleLink href="/a">A title</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Meta data-slot="index-meta">
					<span>4 min</span>
				</PostEntry.Meta>
			</PostEntry>,
		);
		expect(host.querySelector("article")!.getAttribute("data-slot")).toBe("index-row");
		let kind = host.querySelector("[data-slot=index-kind]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=index-title]")!.getBoundingClientRect();
		let meta = host.querySelector("[data-slot=index-meta]")!.getBoundingClientRect();
		expect(kind.right).toBeLessThan(title.left);
		expect(Math.abs(meta.top - title.top)).toBeLessThan(8);
	});
});

describe("PostEntry.Meta spacing", () => {
	/** Space from the start of the second item, where its middot is drawn, to its content. */
	function markSpace(item: JSX.Element, content: string): number {
		let host = mountProbe(
			<PostEntry>
				<PostEntry.Meta>
					<span>Nov 12</span>
					{item}
				</PostEntry.Meta>
			</PostEntry>,
		);
		let second = host.querySelector("[data-slot=post-entry-meta]")!.children[1]!;
		let range = document.createRange();
		range.selectNodeContents(host.querySelector(content)!);
		let space = range.getBoundingClientRect().left - second.getBoundingClientRect().left;
		unmount();
		return space;
	}

	test("sets the same space after the middot before text, tags, a stage and a host", () => {
		let text = markSpace(<b>4 min</b>, "b");
		expect(text).toBeGreaterThan(0);
		let list = (
			<TagList>
				<TagList.Tag href="/tags/css">css</TagList.Tag>
			</TagList>
		);
		expect(markSpace(list, "ul a")).toBeCloseTo(text, 0);
		let stage = (
			<GrowthStage stage="budding" variant="plain">
				Budding
			</GrowthStage>
		);
		expect(markSpace(stage, "[data-slot=growth-stage]")).toBeCloseTo(text, 0);
		let link = <LinkHost href="https://example.com/a" variant="plain" />;
		expect(markSpace(link, "[data-slot=link-host]")).toBeCloseTo(text, 0);
	});
});
