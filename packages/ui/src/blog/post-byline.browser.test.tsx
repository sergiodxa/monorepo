/**
 * Renders `PostByline` and its parts in a real browser: dates as `<time>` read as calendar
 * days in UTC and formatted for the byline's locale, facts joined by middots, the author linked
 * with `rel="author"` beside a portrait, and words a caller can translate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { GrowthStage } from "./growth-stage.js";
import { PostByline } from "./post-byline.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the byline. */
function mount(node: Parameters<typeof render>[0], width = 600): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("[data-slot=post-byline]")!;
}

/** A byline whose facts line holds the publish day, the update and the reading time. */
function Facts(handle: Handle<{ date: string; updated?: string; minutes?: number }>) {
	return () => (
		<PostByline.Facts>
			<PostByline.Date date={handle.props.date} />
			{handle.props.updated === undefined ? null : (
				<PostByline.Updated date={handle.props.updated} />
			)}
			{handle.props.minutes === undefined ? null : (
				<PostByline.Minutes minutes={handle.props.minutes} />
			)}
		</PostByline.Facts>
	);
}

describe("PostByline", () => {
	test("states the day, update and reading time, joined by middots", () => {
		let byline = mount(
			<PostByline>
				<Facts date="2026-01-01" updated="2026-02-14" minutes={8} />
			</PostByline>,
		);
		let times = [...byline.querySelectorAll("time")];
		expect(times.map((time) => time.getAttribute("datetime"))).toEqual([
			"2026-01-01",
			"2026-02-14",
		]);
		expect(times[0]!.textContent).toBe("Jan 1, 2026");
		let facts = byline.querySelector("[data-slot=post-byline-facts]")!;
		expect(facts.textContent).toBe("Jan 1, 2026Updated Feb 14, 20268 min read");
		let items = [...facts.children];
		expect(getComputedStyle(items[0]!, "::before").content).toBe("none");
		expect(getComputedStyle(items[1]!, "::before").content).toBe('"·"');
		expect(getComputedStyle(items[2]!, "::before").content).toBe('"·"');
	});

	test("formats every date for the byline's locale and takes translated words", () => {
		let byline = mount(
			<PostByline locale="es-ES" dateStyle="long">
				<PostByline.Facts>
					<PostByline.Date date="2026-01-01" />
					<PostByline.Updated date="2026-03-02">Actualizado</PostByline.Updated>
					<PostByline.Minutes minutes={5}>min de lectura</PostByline.Minutes>
				</PostByline.Facts>
			</PostByline>,
		);
		let facts = byline.querySelector("[data-slot=post-byline-facts]")!;
		expect(facts.textContent).toBe(
			"1 de enero de 2026Actualizado 2 de marzo de 20265 min de lectura",
		);
	});

	test("credits the author by a link beside the portrait, the text centred on it", () => {
		let byline = mount(
			<PostByline>
				<PostByline.Portrait initials="AP" />
				<PostByline.Author href="/about">Ada Park</PostByline.Author>
				<Facts date="2026-01-01" />
			</PostByline>,
		);
		let link = byline.querySelector("a")!;
		expect(link.textContent).toBe("Ada Park");
		expect(link.getAttribute("rel")).toBe("author");
		let portrait = byline
			.querySelector("[data-slot=post-byline-portrait]")!
			.getBoundingClientRect();
		let name = link.getBoundingClientRect();
		let facts = byline.querySelector("[data-slot=post-byline-facts]")!.getBoundingClientRect();
		expect(portrait.right).toBeLessThanOrEqual(name.left);
		expect(facts.left).toBe(name.left);
		expect(facts.top).toBeGreaterThanOrEqual(name.bottom);
		let middle = (name.top + facts.bottom) / 2;
		expect(Math.abs(middle - (portrait.top + portrait.bottom) / 2)).toBeLessThanOrEqual(2);
		expect(byline.textContent).toContain("AP");
	});

	test("sets the text flush at the start without a portrait", () => {
		let byline = mount(
			<PostByline>
				<PostByline.Author>Ada Park</PostByline.Author>
				<Facts date="2026-01-01" />
			</PostByline>,
		);
		let author = byline.querySelector("[data-slot=post-byline-author]")!;
		expect(author.textContent).toBe("Ada Park");
		expect(author.getBoundingClientRect().left).toBe(byline.getBoundingClientRect().left);
		expect(byline.children.length).toBe(2);
	});

	test("lays out its parts in any order, the portrait still first", () => {
		let byline = mount(
			<PostByline>
				<PostByline.Author>Ada Park</PostByline.Author>
				<Facts date="2026-01-01" />
				<PostByline.Portrait initials="AP" />
			</PostByline>,
		);
		let portrait = byline
			.querySelector("[data-slot=post-byline-portrait]")!
			.getBoundingClientRect();
		let name = byline.querySelector("[data-slot=post-byline-author]")!.getBoundingClientRect();
		expect(portrait.right).toBeLessThanOrEqual(name.left);
	});
});

describe("PostByline parts", () => {
	test("draws a caller's portrait in place of the avatar, before the name", () => {
		let byline = mount(
			<PostByline>
				<PostByline.Portrait initials="AP">
					<img data-testid="mark" alt="" width={40} height={40} />
				</PostByline.Portrait>
				<PostByline.Author>Ada Park</PostByline.Author>
			</PostByline>,
		);
		let portrait = byline.querySelector("[data-slot=post-byline-portrait]")!;
		expect(portrait.querySelector("[data-testid=mark]")).not.toBeNull();
		expect(byline.textContent).not.toContain("AP");
		let name = byline.querySelector("[data-slot=post-byline-author]")!.getBoundingClientRect();
		expect(portrait.getBoundingClientRect().right).toBeLessThanOrEqual(name.left);
	});

	test("sets the Date's children before the publish date", () => {
		let byline = mount(
			<PostByline>
				<PostByline.Facts>
					<PostByline.Date date="2026-11-12">Planted</PostByline.Date>
				</PostByline.Facts>
			</PostByline>,
		);
		let date = byline.querySelector("[data-slot=post-byline-date]")!;
		expect(date.textContent).toBe("Planted Nov 12, 2026");
		expect(date.querySelector("time")?.getAttribute("datetime")).toBe("2026-11-12");
	});

	test("leads each Fact with a middot wherever it sits in the line", () => {
		let byline = mount(
			<PostByline>
				<PostByline.Facts>
					<PostByline.Fact data-testid="lead">Evergreen</PostByline.Fact>
					<PostByline.Date date="2026-11-12" />
					<PostByline.Minutes minutes={4} />
					<PostByline.Fact data-testid="end">Essay</PostByline.Fact>
				</PostByline.Facts>
			</PostByline>,
		);
		let facts = byline.querySelector("[data-slot=post-byline-facts]")!;
		let lead = facts.querySelector("[data-testid=lead]")!;
		let end = facts.querySelector("[data-testid=end]")!;
		expect(facts.firstElementChild).toBe(lead);
		expect(facts.lastElementChild).toBe(end);
		expect(facts.textContent).toBe("EvergreenNov 12, 20264 min readEssay");
		expect(getComputedStyle(lead, "::before").content).toBe("none");
		expect(getComputedStyle(end, "::before").content).toBe('"·"');
		let date = facts.querySelector("[data-slot=post-byline-date]")!;
		expect(getComputedStyle(date, "::before").content).toBe('"·"');
	});

	test("a Date drawn outside a byline formats in en-US", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(<PostByline.Date date="2026-11-12" />, { container: host });
		expect(host.textContent).toBe("Nov 12, 2026");
	});

	test("a caller's data-slot wins on the root and keeps the layout", () => {
		let host = document.createElement("div");
		host.style.width = "600px";
		document.body.appendChild(host);
		mounted = render(
			<PostByline data-slot="lede-byline">
				<PostByline.Portrait data-slot="lede-portrait" initials="AP" />
				<PostByline.Author>Ada Park</PostByline.Author>
			</PostByline>,
			{ container: host },
		);
		let root = host.firstElementChild!;
		expect(root.getAttribute("data-slot")).toBe("lede-byline");
		let portrait = root.querySelector("[data-slot=lede-portrait]")!.getBoundingClientRect();
		let name = root.querySelector("[data-slot=post-byline-author]")!.getBoundingClientRect();
		expect(portrait.right).toBeLessThanOrEqual(name.left);
	});
});

describe("PostByline custom properties", () => {
	test("keeps a middot with 0.5em on each side by default", () => {
		let facts = mount(
			<PostByline>
				<Facts date="2026-01-01" minutes={8} />
			</PostByline>,
		).querySelector<HTMLElement>("[data-slot=post-byline-facts]")!;
		let half = parseFloat(getComputedStyle(facts).fontSize) / 2;
		expect(parseFloat(getComputedStyle(facts).columnGap)).toBe(half);
		expect(parseFloat(getComputedStyle(facts.children[1]!, "::before").marginInlineEnd)).toBe(half);
	});

	test("draws the separator and gap set on the root", () => {
		let byline = mount(
			<PostByline style={{ "--ui-post-byline-separator": '"/"', "--ui-post-byline-gap": "11px" }}>
				<Facts date="2026-01-01" minutes={8} />
			</PostByline>,
		);
		let facts = byline.querySelector<HTMLElement>("[data-slot=post-byline-facts]")!;
		let second = facts.children[1]!;
		expect(getComputedStyle(second, "::before").content).toBe('"/"');
		expect(getComputedStyle(second, "::before").marginInlineEnd).toBe("11px");
		expect(getComputedStyle(facts).columnGap).toBe("11px");
	});

	test("draws no separator when it is set to an empty string", () => {
		let byline = mount(
			<PostByline style={{ "--ui-post-byline-separator": '""' }}>
				<Facts date="2026-01-01" minutes={8} />
			</PostByline>,
		);
		let second = byline.querySelector("[data-slot=post-byline-facts]")!.children[1]!;
		expect(getComputedStyle(second, "::before").content).toBe('""');
	});
});

describe("PostByline.Facts spacing", () => {
	test("sets the same space after the middot before a stage as before text", () => {
		let byline = mount(
			<PostByline>
				<PostByline.Facts>
					<PostByline.Date date="2026-01-01" />
					<span>8 min</span>
					<GrowthStage stage="budding" variant="plain">
						Budding
					</GrowthStage>
				</PostByline.Facts>
			</PostByline>,
		);
		let [, text, stage] = [...byline.querySelector("[data-slot=post-byline-facts]")!.children];
		let space = (item: Element, content: Node) => {
			let range = document.createRange();
			range.selectNodeContents(content);
			return range.getBoundingClientRect().left - item.getBoundingClientRect().left;
		};
		let glyph = stage!.querySelector("svg")!.getBoundingClientRect().left;
		expect(glyph - stage!.getBoundingClientRect().left).toBeCloseTo(space(text!, text!), 0);
	});
});
