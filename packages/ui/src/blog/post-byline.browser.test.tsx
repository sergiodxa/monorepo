/**
 * Renders `PostByline` in a real browser: dates as `<time>` read as calendar days in UTC and
 * formatted for the locale, the update and reading time joined by middots, the author linked
 * with `rel="author"` beside a portrait, and labels a caller can translate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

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

describe("PostByline", () => {
	test("states the day, update and reading time, joined by middots", () => {
		let byline = mount(<PostByline date="2026-01-01" updated="2026-02-14" minutes={8} />);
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

	test("formats for a locale and takes translated labels", () => {
		let byline = mount(
			<PostByline
				date="2026-01-01"
				updated="2026-03-02"
				minutes={5}
				locale="es-ES"
				dateStyle="long"
				minutesLabel="min de lectura"
				updatedLabel="Actualizado"
			/>,
		);
		let facts = byline.querySelector("[data-slot=post-byline-facts]")!;
		expect(facts.textContent).toBe(
			"1 de enero de 2026Actualizado 2 de marzo de 20265 min de lectura",
		);
	});

	test("credits the author by a link beside the portrait", () => {
		let byline = mount(
			<PostByline
				author={{ name: "Ada Park", initials: "AP", href: "/about" }}
				date="2026-01-01"
			/>,
		);
		let link = byline.querySelector("a")!;
		expect(link.textContent).toBe("Ada Park");
		expect(link.getAttribute("rel")).toBe("author");
		let portrait = byline.firstElementChild!.getBoundingClientRect();
		let name = link.getBoundingClientRect();
		expect(portrait.right).toBeLessThanOrEqual(name.left);
		expect(byline.textContent).toContain("AP");
	});

	test("draws no portrait for an author without image or initials", () => {
		let byline = mount(<PostByline author={{ name: "Ada Park" }} date="2026-01-01" />);
		expect(byline.querySelector("[data-slot=post-byline-author]")!.textContent).toBe("Ada Park");
		expect(byline.children.length).toBe(1);
	});
});

describe("PostByline additions", () => {
	test("draws a caller's portrait in place of the avatar, before the name", () => {
		let byline = mount(
			<PostByline
				author={{ name: "Ada Park", initials: "AP" }}
				portrait={<img data-testid="mark" alt="" width={40} height={40} />}
				date="2026-11-12"
			/>,
		);
		let portrait = byline.querySelector("[data-slot=post-byline-portrait]")!;
		expect(portrait.querySelector("[data-testid=mark]")).not.toBeNull();
		expect(byline.querySelectorAll("[data-slot=post-byline-portrait]").length).toBe(1);
		expect(byline.textContent).not.toContain("AP");
		let name = byline.querySelector("[data-slot=post-byline-author]")!.getBoundingClientRect();
		expect(portrait.getBoundingClientRect().right).toBeLessThanOrEqual(name.left);
	});

	test("sets a dateLabel before the publish date", () => {
		let byline = mount(<PostByline date="2026-11-12" dateLabel="Planted" />);
		let date = byline.querySelector("[data-slot=post-byline-date]")!;
		expect(date.textContent).toBe("Planted Nov 12, 2026");
		expect(date.querySelector("time")?.getAttribute("datetime")).toBe("2026-11-12");
	});

	test("adds its children as more facts, each led by a middot", () => {
		let byline = mount(
			<PostByline date="2026-11-12" minutes={4}>
				<span data-testid="badge">Evergreen</span>
			</PostByline>,
		);
		let facts = byline.querySelector("[data-slot=post-byline-facts]")!;
		let badge = facts.querySelector("[data-testid=badge]")!;
		expect(badge.parentElement).toBe(facts);
		expect(facts.lastElementChild).toBe(badge);
		expect(getComputedStyle(badge, "::before").content).toBe('"·"');
	});

	test("childrenPlacement start sets its children before the date, the date then led by a middot", () => {
		let byline = mount(
			<PostByline date="2026-11-12" minutes={4} childrenPlacement="start">
				<span data-testid="badge">Evergreen</span>
			</PostByline>,
		);
		let facts = byline.querySelector("[data-slot=post-byline-facts]")!;
		let badge = facts.querySelector("[data-testid=badge]")!;
		expect(facts.firstElementChild).toBe(badge);
		expect(facts.textContent).toBe("EvergreenNov 12, 20264 min read");
		expect(getComputedStyle(badge, "::before").content).toBe("none");
		let date = facts.querySelector("[data-slot=post-byline-date]")!;
		expect(getComputedStyle(date, "::before").content).toBe('"·"');
	});

	test("a caller's data-slot wins on the root", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(<PostByline data-slot="lede-byline" date="2026-11-12" />, { container: host });
		expect(host.firstElementChild?.getAttribute("data-slot")).toBe("lede-byline");
	});
});

describe("PostByline custom properties", () => {
	test("keeps a middot with 0.5em on each side by default", () => {
		let facts = mount(<PostByline date="2026-01-01" minutes={8} />).querySelector<HTMLElement>(
			"[data-slot=post-byline-facts]",
		)!;
		let half = parseFloat(getComputedStyle(facts).fontSize) / 2;
		expect(parseFloat(getComputedStyle(facts).columnGap)).toBe(half);
		expect(parseFloat(getComputedStyle(facts.children[1]!, "::before").marginInlineEnd)).toBe(half);
	});

	test("draws the separator and gap set on the root", () => {
		let byline = mount(
			<PostByline
				date="2026-01-01"
				minutes={8}
				style={{ "--ui-post-byline-separator": '"/"', "--ui-post-byline-gap": "11px" }}
			/>,
		);
		let facts = byline.querySelector<HTMLElement>("[data-slot=post-byline-facts]")!;
		let second = facts.children[1]!;
		expect(getComputedStyle(second, "::before").content).toBe('"/"');
		expect(getComputedStyle(second, "::before").marginInlineEnd).toBe("11px");
		expect(getComputedStyle(facts).columnGap).toBe("11px");
	});

	test("draws no separator when it is set to an empty string", () => {
		let byline = mount(
			<PostByline date="2026-01-01" minutes={8} style={{ "--ui-post-byline-separator": '""' }} />,
		);
		let second = byline.querySelector("[data-slot=post-byline-facts]")!.children[1]!;
		expect(getComputedStyle(second, "::before").content).toBe('""');
	});
});
