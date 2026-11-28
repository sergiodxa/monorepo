/**
 * Renders `ArchiveList` in a real browser: each group is a section under its heading with a
 * count, days render as `<time>` in UTC, a jump list appears only with more than one group,
 * and the kind moves beside the title once the list is wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import type { ArchiveList as ArchiveListTypes } from "./archive-list.js";

import { ArchiveList } from "./archive-list.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** Two years of posts, newest first. */
const GROUPS: ArchiveListTypes.Group[] = [
	{
		label: "2026",
		id: "2026",
		entries: [
			{
				date: "2026-11-02",
				title: "Cache keys are a contract",
				href: "/cache-keys",
				kind: "Essay",
			},
			{ date: "2026-01-01", title: "A new year of notes", href: "/new-year", kind: "Note" },
		],
	},
	{
		label: "2025",
		entries: [{ date: "2025-12-31", title: "Looking back", href: "/looking-back" }],
	},
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` into a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 720): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

describe("ArchiveList", () => {
	test("sets each group under an h2 heading with its count", () => {
		let host = mount(<ArchiveList groups={GROUPS} />);
		let sections = [...host.querySelectorAll("section")];
		expect(sections).toHaveLength(2);
		let headings = sections.map((section) =>
			document.getElementById(section.getAttribute("aria-labelledby")!)!,
		);
		expect(headings.map((heading) => heading.tagName)).toEqual(["H2", "H2"]);
		expect(headings.map((heading) => heading.textContent)).toEqual(["20262 posts", "20251 post"]);
		expect(headings[0]!.id).toBe("2026");
	});

	test("links a jump list to every group, generated ids included", () => {
		let host = mount(<ArchiveList groups={GROUPS} />);
		let links = [...host.querySelectorAll<HTMLAnchorElement>("nav[aria-label='Jump to'] a")];
		expect(links.map((link) => link.textContent)).toEqual(["2026", "2025"]);
		for (let link of links) {
			expect(document.getElementById(link.getAttribute("href")!.slice(1))).not.toBeNull();
		}
	});

	test("leaves the jump list out for a single group", () => {
		let host = mount(<ArchiveList groups={[GROUPS[0]!]} />);
		expect(host.querySelector("nav")).toBeNull();
	});

	test("writes each day as a UTC calendar date in the locale", () => {
		let host = mount(<ArchiveList groups={GROUPS} locale="es-ES" />);
		let times = [...host.querySelectorAll("time")];
		expect(times.map((time) => time.getAttribute("datetime"))).toEqual([
			"2026-11-02",
			"2026-01-01",
			"2025-12-31",
		]);
		expect(times[1]!.textContent).toBe("1 ene");
		expect(times[2]!.textContent).toBe("31 dic");
	});

	test("follows the ambient heading scope", () => {
		let host = mount(
			<HeadingScope level={3}>
				<ArchiveList groups={GROUPS} />
			</HeadingScope>,
		);
		expect(host.querySelectorAll("h3")).toHaveLength(2);
	});

	test("puts the kind before the title when wide and under it when narrow", () => {
		let parts = (host: HTMLElement) => {
			let entry = host.querySelector("[data-slot=archive-list-entry]")!;
			return {
				time: entry.querySelector("time")!.getBoundingClientRect(),
				kind: entry.querySelector("[data-slot=archive-list-kind]")!.getBoundingClientRect(),
				title: entry.querySelector("[data-slot=archive-list-title]")!.getBoundingClientRect(),
			};
		};
		let wide = parts(mount(<ArchiveList groups={GROUPS} />, 720));
		expect(wide.kind.left).toBeGreaterThan(wide.time.right);
		expect(wide.title.left).toBeGreaterThan(wide.kind.right);
		expect(Math.abs(wide.kind.top - wide.title.top)).toBeLessThan(8);
		document.body.replaceChildren();
		let narrow = parts(mount(<ArchiveList groups={GROUPS} />, 340));
		expect(narrow.kind.top).toBeGreaterThanOrEqual(narrow.title.bottom - 1);
		expect(Math.round(narrow.kind.left)).toBe(Math.round(narrow.title.left));
	});
});

describe("ArchiveList additions", () => {
	test("sets an entry's extra after its title on the same line", () => {
		let host = mount(
			<ArchiveList
				groups={[
					{
						label: "2026",
						entries: [
							{
								date: "2026-11-02",
								title: "Cache keys",
								href: "/cache-keys",
								kind: "Essay",
								extra: <span data-region="badge">Updated</span>,
							},
							{ date: "2026-10-02", title: "Plain", href: "/plain", kind: "Note" },
						],
					},
				]}
			/>,
		);
		let title = host.querySelector<HTMLElement>("[data-slot=archive-list-title]")!;
		let badge = host.querySelector<HTMLElement>("[data-region=badge]")!;
		expect(badge.getBoundingClientRect().left).toBeGreaterThan(title.getBoundingClientRect().right);
		expect(
			Math.abs(badge.getBoundingClientRect().top - title.getBoundingClientRect().top),
		).toBeLessThan(6);
		let titles = [...host.querySelectorAll<HTMLElement>("[data-slot=archive-list-title]")];
		expect(titles[0]!.getBoundingClientRect().left).toBe(titles[1]!.getBoundingClientRect().left);
		expect(titles[0]!.querySelector("[data-region=badge]")).toBeNull();
	});

	test("restyles days, kinds, titles and rules from its root", () => {
		let host = mount(
			<ArchiveList
				groups={GROUPS}
				style={{
					"--ui-archive-list-day-fg": "rgb(1, 2, 3)",
					"--ui-archive-list-day-font-family": "monospace",
					"--ui-archive-list-kind-fg": "rgb(4, 5, 6)",
					"--ui-archive-list-kind-font-family": "serif",
					"--ui-archive-list-title-font-family": "serif",
					"--ui-archive-list-rule-color": "rgb(7, 8, 9)",
					"--ui-archive-list-rule-style": "dotted",
					"--ui-archive-list-scroll-margin": "80px",
				}}
			/>,
		);
		let day = getComputedStyle(host.querySelector("[data-slot=archive-list-entry] time")!);
		expect(day.color).toBe("rgb(1, 2, 3)");
		expect(day.fontFamily).toBe("monospace");
		let kind = getComputedStyle(host.querySelector("[data-slot=archive-list-kind]")!);
		expect(kind.color).toBe("rgb(4, 5, 6)");
		expect(kind.fontFamily).toBe("serif");
		expect(getComputedStyle(host.querySelector("[data-slot=archive-list-title]")!).fontFamily).toBe(
			"serif",
		);
		let entry = getComputedStyle(host.querySelector("[data-slot=archive-list-entry]")!);
		expect(entry.borderBottomColor).toBe("rgb(7, 8, 9)");
		expect(entry.borderBottomStyle).toBe("dotted");
		expect(getComputedStyle(host.querySelector("h2")!).scrollMarginTop).toBe("80px");
	});

	test("keeps a solid rule and a 1rem scroll margin by default", () => {
		document.documentElement.style.setProperty("--ui-neutral-border", "rgb(200, 200, 200)");
		let host = mount(<ArchiveList groups={GROUPS} />);
		expect(
			getComputedStyle(host.querySelector("[data-slot=archive-list-entry]")!).borderBottomStyle,
		).toBe("solid");
		expect(getComputedStyle(host.querySelector("h2")!).scrollMarginTop).toBe("16px");
		document.documentElement.style.removeProperty("--ui-neutral-border");
	});
});

describe("ArchiveList headings, columns and leads", () => {
	test("drops the jump list when jumpLabel is false", () => {
		let host = mount(<ArchiveList groups={GROUPS} jumpLabel={false} />);
		expect(host.querySelector("[data-slot=archive-list-jump]")).toBeNull();
		expect(host.querySelectorAll("[data-slot=archive-list-group]")).toHaveLength(2);
	});

	test("restyles group headings from its root", () => {
		let host = mount(
			<ArchiveList
				groups={GROUPS}
				style={{
					"--ui-archive-list-heading-font-family": "serif",
					"--ui-archive-list-heading-font-size": "13px",
					"--ui-archive-list-heading-font-weight": "400",
					"--ui-archive-list-heading-fg": "rgb(1, 2, 3)",
					"--ui-archive-list-heading-text-transform": "uppercase",
					"--ui-archive-list-heading-letter-spacing": "3px",
					"--ui-archive-list-heading-border-color": "rgb(4, 5, 6)",
				}}
			/>,
		);
		let heading = getComputedStyle(host.querySelector("h2")!);
		expect(heading.fontFamily).toBe("serif");
		expect(heading.fontSize).toBe("13px");
		expect(heading.fontWeight).toBe("400");
		expect(heading.color).toBe("rgb(1, 2, 3)");
		expect(heading.textTransform).toBe("uppercase");
		expect(heading.letterSpacing).toBe("3px");
		expect(heading.borderBottomColor).toBe("rgb(4, 5, 6)");
	});

	test("keeps a bold 20px heading over a solid rule by default", () => {
		document.documentElement.style.setProperty("--ui-neutral-border-strong", "rgb(120, 120, 120)");
		let heading = getComputedStyle(mount(<ArchiveList groups={GROUPS} />).querySelector("h2")!);
		expect(heading.fontSize).toBe("20px");
		expect(heading.fontWeight).toBe("700");
		expect(heading.textTransform).toBe("none");
		expect(heading.borderBottomWidth).toBe("1px");
		expect(heading.borderBottomStyle).toBe("solid");
		expect(heading.borderBottomColor).toBe("rgb(120, 120, 120)");
		document.documentElement.style.removeProperty("--ui-neutral-border-strong");
	});

	test("sizes the day column, kind and title from its root", () => {
		let host = mount(
			<ArchiveList
				groups={GROUPS}
				style={{
					"--ui-archive-list-day-width": "120px",
					"--ui-archive-list-kind-font-size": "9px",
					"--ui-archive-list-kind-letter-spacing": "4px",
					"--ui-archive-list-title-font-size": "21px",
				}}
			/>,
		);
		let entry = host.querySelector<HTMLElement>("[data-slot=archive-list-entry]")!;
		expect(getComputedStyle(entry).gridTemplateColumns.split(" ")[0]).toBe("120px");
		let kind = getComputedStyle(entry.querySelector("[data-slot=archive-list-kind]")!);
		expect(kind.fontSize).toBe("9px");
		expect(kind.letterSpacing).toBe("4px");
		expect(getComputedStyle(entry.querySelector("[data-slot=archive-list-title]")!).fontSize).toBe(
			"21px",
		);
	});

	test("keeps a 72px day column, 12px kind and inherited title size by default", () => {
		let host = mount(<ArchiveList groups={GROUPS} />);
		let entry = host.querySelector<HTMLElement>("[data-slot=archive-list-entry]")!;
		expect(getComputedStyle(entry).gridTemplateColumns.split(" ")[0]).toBe("72px");
		expect(getComputedStyle(entry.querySelector("[data-slot=archive-list-kind]")!).fontSize).toBe(
			"12px",
		);
		expect(getComputedStyle(entry.querySelector("[data-slot=archive-list-title]")!).fontSize).toBe(
			getComputedStyle(entry).fontSize,
		);
	});

	test("sets an entry's lead before its title on the same line", () => {
		let host = mount(
			<ArchiveList
				groups={[
					{
						label: "2026",
						entries: [
							{
								date: "2026-11-02",
								title: "Cache keys",
								href: "/cache-keys",
								lead: <span data-region="mark">★</span>,
							},
						],
					},
				]}
			/>,
		);
		let title = host.querySelector<HTMLElement>("[data-slot=archive-list-title]")!;
		let mark = host.querySelector<HTMLElement>("[data-region=mark]")!;
		expect(mark.getBoundingClientRect().right).toBeLessThanOrEqual(
			title.getBoundingClientRect().left,
		);
		expect(
			Math.abs(mark.getBoundingClientRect().top - title.getBoundingClientRect().top),
		).toBeLessThan(6);
		expect(host.querySelector("[data-slot=archive-list-extra]")).toBeNull();
	});
});

describe("ArchiveList extra placement and count", () => {
	/** One group whose first entry carries a badge as its `extra`. */
	const WITH_EXTRA: ArchiveListTypes.Group[] = [
		{
			label: "2026",
			entries: [
				{
					date: "2026-11-02",
					title: "Cache keys",
					href: "/cache-keys",
					kind: "Essay",
					extra: <span data-testid="badge">Updated</span>,
				},
			],
		},
	];

	test("end sets the extra in a column at the line's end once the list is wide", () => {
		let host = mount(<ArchiveList groups={WITH_EXTRA} extraPlacement="end" />);
		let entry = host.querySelector("[data-slot=archive-list-entry]")!.getBoundingClientRect();
		let extra = host.querySelector("[data-slot=archive-list-extra]")!;
		let title = host.querySelector("[data-slot=archive-list-title]")!.getBoundingClientRect();
		expect(extra.parentElement?.getAttribute("data-slot")).toBe("archive-list-entry");
		let box = extra.getBoundingClientRect();
		expect(box.right).toBeCloseTo(entry.right, 0);
		expect(box.left).toBeGreaterThan(title.right);
		expect(Math.abs(box.top - title.top)).toBeLessThan(6);
		expect(host.querySelector("[data-slot=archive-list-main]")).toBeNull();
	});

	test("end sets the extra under the title on a narrow list", () => {
		let host = mount(<ArchiveList groups={WITH_EXTRA} extraPlacement="end" />, 320);
		let extra = host.querySelector("[data-slot=archive-list-extra]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=archive-list-title]")!.getBoundingClientRect();
		let kind = host.querySelector("[data-slot=archive-list-kind]")!.getBoundingClientRect();
		expect(extra.left).toBeCloseTo(title.left, 0);
		expect(extra.top).toBeGreaterThanOrEqual(kind.bottom);
	});

	test("inline keeps the extra after the title on its line by default", () => {
		let host = mount(<ArchiveList groups={WITH_EXTRA} />);
		let extra = host.querySelector("[data-slot=archive-list-extra]")!;
		expect(extra.parentElement?.getAttribute("data-slot")).toBe("archive-list-main");
	});

	test("draws no count element when countLabel returns an empty string", () => {
		let host = mount(<ArchiveList groups={GROUPS} countLabel={() => ""} />);
		expect(host.querySelector("[data-slot=archive-list-count]")).toBeNull();
		expect(host.querySelector("h2")!.textContent).toBe("2026");
	});
});
