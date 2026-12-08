/**
 * Renders `ArchiveList` in a real browser: each group is a section under its heading with a
 * count, days render as `<time>` in UTC, a jump list appears only with more than one group,
 * and the kind moves beside the title once the list is wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { ArchiveList } from "./archive-list.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** One post as the archive draws it. */
interface Post {
	date: string;
	title: string;
	href: string;
	kind?: string;
}

/** Two years of posts, newest first. */
const YEARS: { label: string; id?: string; posts: Post[] }[] = [
	{
		label: "2026",
		id: "2026",
		posts: [
			{
				date: "2026-11-02",
				title: "Cache keys are a contract",
				href: "/cache-keys",
				kind: "Essay",
			},
			{ date: "2026-01-01", title: "A new year of notes", href: "/new-year", kind: "Note" },
		],
	},
	{ label: "2025", posts: [{ date: "2025-12-31", title: "Looking back", href: "/looking-back" }] },
];

namespace Archive {
	export interface Props extends Partial<ArchiveList.Props> {
		years?: typeof YEARS;
		jump?: boolean;
	}
}

/** The archive composed from its parts the way a blog writes it: jump list, groups, entries. */
function Archive(handle: Handle<Archive.Props>) {
	return () => {
		let { years = YEARS, jump = years.length > 1, ...rest } = handle.props;
		return (
			<ArchiveList {...rest}>
				{jump ? (
					<ArchiveList.Jump>
						{years.map((year) => (
							<ArchiveList.JumpLink href={`#${year.id ?? `y${year.label}`}`}>
								{year.label}
							</ArchiveList.JumpLink>
						))}
					</ArchiveList.Jump>
				) : null}
				{years.map((year) => (
					<ArchiveList.Group id={year.id ?? `y${year.label}`}>
						<ArchiveList.Heading>
							{year.label}
							<ArchiveList.Count>
								{year.posts.length === 1 ? "1 post" : `${year.posts.length} posts`}
							</ArchiveList.Count>
						</ArchiveList.Heading>
						<ArchiveList.Entries>
							{year.posts.map((post) => (
								<ArchiveList.Entry>
									<ArchiveList.Day date={post.date} />
									{post.kind === undefined ? null : (
										<ArchiveList.Kind>{post.kind}</ArchiveList.Kind>
									)}
									<ArchiveList.Title href={post.href}>{post.title}</ArchiveList.Title>
								</ArchiveList.Entry>
							))}
						</ArchiveList.Entries>
					</ArchiveList.Group>
				))}
			</ArchiveList>
		);
	};
}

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
		let host = mount(<Archive />);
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
		let host = mount(<Archive />);
		let links = [...host.querySelectorAll<HTMLAnchorElement>("nav[aria-label='Jump to'] a")];
		expect(links.map((link) => link.textContent)).toEqual(["2026", "2025"]);
		for (let link of links) {
			expect(document.getElementById(link.getAttribute("href")!.slice(1))).not.toBeNull();
		}
	});

	test("leaves the jump list out for a single group", () => {
		let host = mount(<Archive years={[YEARS[0]!]} />);
		expect(host.querySelector("nav")).toBeNull();
	});

	test("writes each day as a UTC calendar date in the locale", () => {
		let host = mount(<Archive locale="es-ES" />);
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
				<Archive />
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
		let wide = parts(mount(<Archive />, 720));
		expect(wide.kind.left).toBeGreaterThan(wide.time.right);
		expect(wide.title.left).toBeGreaterThan(wide.kind.right);
		expect(Math.abs(wide.kind.top - wide.title.top)).toBeLessThan(8);
		document.body.replaceChildren();
		let narrow = parts(mount(<Archive />, 340));
		expect(narrow.kind.top).toBeGreaterThanOrEqual(narrow.title.bottom - 1);
		expect(Math.round(narrow.kind.left)).toBe(Math.round(narrow.title.left));
	});
});

describe("ArchiveList additions", () => {
	test("sets an extra written in the title's line after the title", () => {
		let host = mount(
			<ArchiveList>
				<ArchiveList.Entries>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2026-11-02" />
						<ArchiveList.Kind>Essay</ArchiveList.Kind>
						<ArchiveList.Main>
							<ArchiveList.Title href="/cache-keys">Cache keys</ArchiveList.Title>
							<ArchiveList.Extra data-region="badge">Updated</ArchiveList.Extra>
						</ArchiveList.Main>
					</ArchiveList.Entry>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2026-10-02" />
						<ArchiveList.Kind>Note</ArchiveList.Kind>
						<ArchiveList.Title href="/plain">Plain</ArchiveList.Title>
					</ArchiveList.Entry>
				</ArchiveList.Entries>
			</ArchiveList>,
		);
		let title = host.querySelector<HTMLElement>("[data-slot=archive-list-title]")!;
		let badge = host.querySelector<HTMLElement>("[data-region=badge]")!;
		expect(badge.getBoundingClientRect().left).toBeGreaterThan(title.getBoundingClientRect().right);
		expect(
			Math.abs(badge.getBoundingClientRect().top - title.getBoundingClientRect().top),
		).toBeLessThan(6);
		let titles = [...host.querySelectorAll<HTMLElement>("[data-slot=archive-list-title]")];
		expect(titles[0]!.getBoundingClientRect().left).toBe(titles[1]!.getBoundingClientRect().left);
	});

	test("restyles days, kinds, titles and rules from its root", () => {
		let host = mount(
			<Archive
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
		let host = mount(<Archive />);
		expect(
			getComputedStyle(host.querySelector("[data-slot=archive-list-entry]")!).borderBottomStyle,
		).toBe("solid");
		expect(getComputedStyle(host.querySelector("h2")!).scrollMarginTop).toBe("16px");
		document.documentElement.style.removeProperty("--ui-neutral-border");
	});
});

describe("ArchiveList headings, columns and leads", () => {
	test("drops the jump list when jumpLabel is false", () => {
		let host = mount(<Archive jump={false} />);
		expect(host.querySelector("[data-slot=archive-list-jump]")).toBeNull();
		expect(host.querySelectorAll("[data-slot=archive-list-group]")).toHaveLength(2);
	});

	test("restyles group headings from its root", () => {
		let host = mount(
			<Archive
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
		let heading = getComputedStyle(mount(<Archive />).querySelector("h2")!);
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
			<Archive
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
		let host = mount(<Archive />);
		let entry = host.querySelector<HTMLElement>("[data-slot=archive-list-entry]")!;
		expect(getComputedStyle(entry).gridTemplateColumns.split(" ")[0]).toBe("72px");
		expect(getComputedStyle(entry.querySelector("[data-slot=archive-list-kind]")!).fontSize).toBe(
			"12px",
		);
		expect(getComputedStyle(entry.querySelector("[data-slot=archive-list-title]")!).fontSize).toBe(
			getComputedStyle(entry).fontSize,
		);
	});

	test("sets an extra written before the title ahead of it on the same line", () => {
		let host = mount(
			<ArchiveList>
				<ArchiveList.Entries>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2026-11-02" />
						<ArchiveList.Main>
							<ArchiveList.Extra data-region="mark">★</ArchiveList.Extra>
							<ArchiveList.Title href="/cache-keys">Cache keys</ArchiveList.Title>
						</ArchiveList.Main>
					</ArchiveList.Entry>
				</ArchiveList.Entries>
			</ArchiveList>,
		);
		let title = host.querySelector<HTMLElement>("[data-slot=archive-list-title]")!;
		let mark = host.querySelector<HTMLElement>("[data-region=mark]")!;
		expect(mark.getBoundingClientRect().right).toBeLessThanOrEqual(
			title.getBoundingClientRect().left,
		);
		expect(
			Math.abs(mark.getBoundingClientRect().top - title.getBoundingClientRect().top),
		).toBeLessThan(6);
	});
});

namespace WithEndExtra {
	export interface Props {
		kind?: boolean;
	}
}

/** One entry with a badge written directly in the entry, after its title. */
function WithEndExtra(handle: Handle<WithEndExtra.Props>) {
	return () => (
		<ArchiveList>
			<ArchiveList.Entries>
				<ArchiveList.Entry>
					<ArchiveList.Day date="2026-11-02" />
					{handle.props.kind === false ? null : <ArchiveList.Kind>Essay</ArchiveList.Kind>}
					<ArchiveList.Title href="/cache-keys">Cache keys</ArchiveList.Title>
					<ArchiveList.Extra>Updated</ArchiveList.Extra>
				</ArchiveList.Entry>
			</ArchiveList.Entries>
		</ArchiveList>
	);
}

describe("ArchiveList parts in any arrangement", () => {
	test("an extra written in the entry takes a column at the line's end once wide", () => {
		let host = mount(<WithEndExtra />);
		let entry = host.querySelector("[data-slot=archive-list-entry]")!.getBoundingClientRect();
		let extra = host.querySelector("[data-slot=archive-list-extra]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=archive-list-title]")!.getBoundingClientRect();
		expect(extra.right).toBeCloseTo(entry.right, 0);
		expect(extra.left).toBeGreaterThan(title.right);
		expect(Math.abs(extra.top - title.top)).toBeLessThan(6);
	});

	test("an extra written in the entry sits under the title on a narrow list", () => {
		let host = mount(<WithEndExtra />, 320);
		let extra = host.querySelector("[data-slot=archive-list-extra]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=archive-list-title]")!.getBoundingClientRect();
		let kind = host.querySelector("[data-slot=archive-list-kind]")!.getBoundingClientRect();
		expect(extra.left).toBeCloseTo(title.left, 0);
		expect(extra.top).toBeGreaterThanOrEqual(kind.bottom);
	});

	test("a missing kind leaves no empty column before the title", () => {
		let host = mount(<WithEndExtra kind={false} />);
		let day = host.querySelector("[data-slot=archive-list-day]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=archive-list-title]")!.getBoundingClientRect();
		expect(title.left - day.right).toBeCloseTo(16, 0);
	});

	test("a missing day lets the title start the line", () => {
		let host = mount(
			<ArchiveList>
				<ArchiveList.Entries>
					<ArchiveList.Entry>
						<ArchiveList.Title href="/a">A</ArchiveList.Title>
					</ArchiveList.Entry>
				</ArchiveList.Entries>
			</ArchiveList>,
		);
		let entry = host.querySelector("[data-slot=archive-list-entry]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=archive-list-title]")!.getBoundingClientRect();
		expect(title.left).toBeCloseTo(entry.left, 0);
	});

	test("draws no count when the heading leaves it out", () => {
		let host = mount(
			<ArchiveList>
				<ArchiveList.Group id="2026">
					<ArchiveList.Heading>2026</ArchiveList.Heading>
				</ArchiveList.Group>
			</ArchiveList>,
		);
		expect(host.querySelector("[data-slot=archive-list-count]")).toBeNull();
		expect(host.querySelector("h2")!.textContent).toBe("2026");
		expect(host.querySelector("section")!.getAttribute("aria-labelledby")).toBe("2026");
	});

	test("names a group by a generated heading id when given none", () => {
		let host = mount(
			<ArchiveList>
				<ArchiveList.Group>
					<ArchiveList.Heading>2026</ArchiveList.Heading>
				</ArchiveList.Group>
			</ArchiveList>,
		);
		let id = host.querySelector("section")!.getAttribute("aria-labelledby")!;
		expect(id).not.toBe("");
		expect(host.querySelector("h2")!.id).toBe(id);
	});
});
