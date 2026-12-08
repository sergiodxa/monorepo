/**
 * Renders `TagList` in a real browser: a labelled list of links led by a prefix hidden from
 * assistive technology, nothing at all for no tags, and tags that wrap onto new lines whole
 * rather than breaking inside a name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { TagList } from "./tag-list.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** Tags long enough to need two lines in a narrow column. */
const TAGS = ["caching", "http semantics", "edge workers", "databases", "typography"].map(
	(label) => ({ label, href: `/tags/${label.replaceAll(" ", "-")}` }),
);

let mounted: RenderResult | undefined;

/** Every tag in `tags` as a {@link TagList.Tag} part. */
function tagsOf(tags: { label: string; href: string }[]) {
	return tags.map((tag) => <TagList.Tag href={tag.href}>{tag.label}</TagList.Tag>);
}

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: Parameters<typeof render>[0], width = 600): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

describe("TagList", () => {
	test("lists every tag as a link under the list's label", () => {
		let host = mount(<TagList>{tagsOf(TAGS)}</TagList>);
		let list = host.querySelector("ul")!;
		expect(list.getAttribute("aria-label")).toBe("Tags");
		let links = [...list.querySelectorAll("li > a")];
		expect(links.map((link) => link.getAttribute("href"))).toEqual(TAGS.map((tag) => tag.href));
		expect(links[0]!.textContent).toBe("#caching");
		expect(links[0]!.querySelector("[aria-hidden=true]")?.textContent).toBe("#");
	});

	test("takes a caller's prefix and label, and an empty prefix shows bare names", () => {
		let host = mount(
			<TagList prefix="" aria-label="Topics">
				{tagsOf(TAGS.slice(0, 1))}
			</TagList>,
		);
		expect(host.querySelector("ul")!.getAttribute("aria-label")).toBe("Topics");
		expect(host.querySelector("a")!.textContent).toBe("caching");
		expect(host.querySelector("[aria-hidden]")).toBeNull();
	});

	test("sets a tag's native attributes on its link", () => {
		let host = mount(
			<TagList>
				<TagList.Tag href="/tags/http" aria-current="page" rel="tag">
					http
				</TagList.Tag>
			</TagList>,
		);
		let link = host.querySelector("li > a")!;
		expect(link.getAttribute("aria-current")).toBe("page");
		expect(link.getAttribute("rel")).toBe("tag");
		expect(link.getAttribute("data-slot")).toBe("tag-list-link");
	});

	test("draws a tag alone with the default prefix", () => {
		let host = mount(<TagList.Tag href="/tags/http">http</TagList.Tag>);
		expect(host.querySelector("a")!.textContent).toBe("#http");
	});

	test("renders nothing for a post without tags", () => {
		let host = mount(<TagList>{tagsOf([])}</TagList>);
		expect(host.querySelector("ul")).toBeNull();
	});

	test("wraps onto more lines in a narrow column, each tag kept whole", () => {
		let host = mount(<TagList>{tagsOf(TAGS)}</TagList>, 160);
		let items = [...host.querySelectorAll("li")];
		let rows = new Set(items.map((item) => Math.round(item.getBoundingClientRect().top)));
		expect(rows.size).toBeGreaterThan(1);
		for (let link of host.querySelectorAll("a")) {
			let tops = new Set([...link.getClientRects()].map((rect) => Math.round(rect.top)));
			expect(tops.size, link.textContent ?? "").toBe(1);
		}
	});
});

describe("TagList custom properties", () => {
	test("restyle every link from the list's root", () => {
		let host = mount(
			<TagList
				style={{
					"--ui-tag-list-link-fg": "rgb(1, 2, 3)",
					"--ui-tag-list-link-font-family": "monospace",
					"--ui-tag-list-link-font-size": "11px",
					"--ui-tag-list-link-font-weight": "700",
					"--ui-tag-list-link-text-transform": "uppercase",
					"--ui-tag-list-link-border": "2px solid rgb(4, 5, 6)",
					"--ui-tag-list-link-radius": "9px",
					"--ui-tag-list-link-padding": "3px 6px",
					"--ui-tag-list-link-bg": "rgb(7, 8, 9)",
				}}
			>
				{tagsOf(TAGS)}
			</TagList>,
		);
		let style = getComputedStyle(host.querySelector("[data-slot=tag-list-link]")!);
		expect(style.color).toBe("rgb(1, 2, 3)");
		expect(style.fontFamily).toBe("monospace");
		expect(style.fontSize).toBe("11px");
		expect(style.fontWeight).toBe("700");
		expect(style.textTransform).toBe("uppercase");
		expect(style.borderTopWidth).toBe("2px");
		expect(style.borderTopColor).toBe("rgb(4, 5, 6)");
		expect(style.borderTopLeftRadius).toBe("9px");
		expect(style.paddingInlineStart).toBe("6px");
		expect(style.backgroundColor).toBe("rgb(7, 8, 9)");
	});

	test("draw plain links with no chip by default", () => {
		let style = getComputedStyle(mount(<TagList>{tagsOf(TAGS)}</TagList>).querySelector("a")!);
		expect(style.borderTopStyle).toBe("none");
		expect(style.paddingInlineStart).toBe("0px");
		expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		expect(style.textTransform).toBe("none");
	});

	test("set the colour a link takes under the pointer", async () => {
		let host = mount(
			<TagList style={{ "--ui-tag-list-link-hover-fg": "rgb(9, 9, 9)" }}>{tagsOf(TAGS)}</TagList>,
		);
		let link = host.querySelector("a")!;
		await userEvent.hover(link);
		expect(getComputedStyle(link).color).toBe("rgb(9, 9, 9)");
	});

	test("join the tags with a separator only when one is set", () => {
		let plain = mount(<TagList>{tagsOf(TAGS)}</TagList>);
		expect(getComputedStyle(plain.querySelectorAll("li")[0]!, "::after").content).toBe("none");
		mounted?.cleanup();
		document.body.replaceChildren();

		let joined = mount(
			<TagList
				style={{ "--ui-tag-list-separator": '"/"', "--ui-tag-list-separator-fg": "rgb(1, 1, 1)" }}
			>
				{tagsOf(TAGS)}
			</TagList>,
		);
		let items = joined.querySelectorAll("li");
		expect(getComputedStyle(items[0]!, "::after").content).toBe('"/"');
		expect(getComputedStyle(items[0]!, "::after").color).toBe("rgb(1, 1, 1)");
		expect(getComputedStyle(items[items.length - 1]!, "::after").content).toBe("none");
		expect(getComputedStyle(items[1]!, "::before").content).toBe("none");
	});

	test("end the line before a wrap with the separator", () => {
		let host = document.createElement("div");
		host.style.width = "90px";
		document.body.appendChild(host);
		mounted = render(
			<TagList style={{ "--ui-tag-list-separator": '","' }}>{tagsOf(TAGS)}</TagList>,
			{
				container: host,
			},
		);
		let items = [...host.querySelectorAll("li")];
		let firstWrapped = items.findIndex(
			(item) => item.getBoundingClientRect().top > items[0]!.getBoundingClientRect().top + 2,
		);
		expect(firstWrapped).toBeGreaterThan(0);
		let before = items[firstWrapped - 1]!;
		expect(getComputedStyle(before, "::after").content).toBe('","');
		expect(getComputedStyle(items[firstWrapped]!, "::before").content).toBe("none");
	});

	test("a caller's data-slot wins on the root", () => {
		let host = mount(<TagList data-slot="post-tags">{tagsOf(TAGS)}</TagList>);
		expect(host.querySelector("ul")!.getAttribute("data-slot")).toBe("post-tags");
	});
});
