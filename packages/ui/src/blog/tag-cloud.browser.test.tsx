/**
 * Renders `TagCloud` in a real browser: tags wrap in a row, size grows with use in five
 * steps, equal counts sit on the middle step, and every count is read out as words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { maxIs } from "@sdxc/u/size";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { TagCloud } from "./tag-cloud.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** One tag and how many posts carry it. */
interface TagData {
	label: string;
	href: string;
	count: number;
}

/** Tags from least to most used. */
const TAGS: TagData[] = [
	{ label: "accessibility", href: "/tags/accessibility", count: 1 },
	{ label: "css", href: "/tags/css", count: 4 },
	{ label: "performance", href: "/tags/performance", count: 7 },
	{ label: "caching", href: "/tags/caching", count: 13 },
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

namespace Cloud {
	export interface Props extends TagCloud.Props {
		tags?: TagData[];
		/** Leaves the visible counts out, keeping the words for screen readers. */
		hideCounts?: boolean;
		/** Leaves the range out, so every tag sits on one size. */
		unweighted?: boolean;
	}
}

/** The cloud composed from its parts, its range taken from the tags' counts. */
function Cloud(handle: Handle<Cloud.Props>) {
	return () => {
		let { tags = TAGS, hideCounts = false, unweighted = false, ...rest } = handle.props;
		let counts = tags.map((tag) => tag.count);
		let range = unweighted ? undefined : { least: Math.min(...counts), most: Math.max(...counts) };
		return (
			<TagCloud range={range} {...rest}>
				{tags.map((tag) => (
					<TagCloud.Tag href={tag.href} count={tag.count}>
						{tag.label}
						{hideCounts ? null : <TagCloud.Count />}
						<TagCloud.CountLabel>
							{" "}
							({tag.count === 1 ? "1 post" : `${tag.count} posts`})
						</TagCloud.CountLabel>
					</TagCloud.Tag>
				))}
			</TagCloud>
		);
	};
}

/** Mounts a cloud `width` pixels wide and returns its list. */
function mount(props: Partial<Cloud.Props> = {}, width = 600): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(<Cloud {...props} />, { container: host });
	return host.querySelector("ul")!;
}

/** The rendered font size of every tag link, in pixels. */
function sizes(list: HTMLElement): number[] {
	return [...list.querySelectorAll("a")].map((link) => parseFloat(getComputedStyle(link).fontSize));
}

describe("TagCloud", () => {
	test("steps the weight from the least to the most used tag", () => {
		let list = mount();
		expect([...list.querySelectorAll("a")].map((link) => link.dataset.weight)).toEqual([
			"1",
			"2",
			"3",
			"5",
		]);
		let rendered = sizes(list);
		expect([...rendered].sort((a, b) => a - b)).toEqual(rendered);
		expect(rendered.at(-1)! / rendered[0]!).toBeGreaterThan(1.7);
	});

	test("shows each count and reads it out as words", () => {
		let link = mount().querySelector<HTMLAnchorElement>("a[href='/tags/caching']")!;
		expect(link.querySelector("[data-slot=tag-cloud-count]")?.textContent).toBe("13");
		expect(link.querySelector("[data-slot=tag-cloud-count]")?.getAttribute("aria-hidden")).toBe(
			"true",
		);
		expect(link.textContent).toBe("caching13 (13 posts)");
		expect(mount().getAttribute("aria-label")).toBe("Tags");
	});

	test("sets every tag on the middle step when counts are equal", () => {
		let list = mount({ tags: TAGS.map((tag) => ({ ...tag, count: 2 })) });
		expect(new Set([...list.querySelectorAll("a")].map((link) => link.dataset.weight))).toEqual(
			new Set(["3"]),
		);
	});

	test("scales every size by the scale prop", () => {
		let base = sizes(mount());
		document.body.replaceChildren();
		let scaled = sizes(mount({ scale: 1.5 }));
		expect(scaled[0]! / base[0]!).toBeCloseTo(1.5, 1);
	});

	test("wraps onto more lines in a narrow column", () => {
		let wrapped = (list: HTMLElement) => {
			let items = [...list.querySelectorAll("li")].map((item) => item.getBoundingClientRect());
			return items.filter((item) => item.top >= items[0]!.bottom).length;
		};
		expect(wrapped(mount({}, 800))).toBe(0);
		document.body.replaceChildren();
		expect(wrapped(mount({}, 160))).toBeGreaterThan(0);
	});
});

describe("TagCloud custom properties", () => {
	test("restyle every link and count from the cloud's root", async () => {
		let list = mount({
			style: {
				"--ui-tag-cloud-link-fg": "rgb(1, 2, 3)",
				"--ui-tag-cloud-link-hover-fg": "rgb(4, 5, 6)",
				"--ui-tag-cloud-link-font-family": "serif",
				"--ui-tag-cloud-count-fg": "rgb(7, 8, 9)",
			},
		});
		let links = list.querySelectorAll("a");
		expect(getComputedStyle(links[0]!).color).toBe("rgb(1, 2, 3)");
		expect(getComputedStyle(links[0]!).fontFamily).toBe("serif");
		expect(getComputedStyle(list.querySelector("[data-slot=tag-cloud-count]")!).color).toBe(
			"rgb(7, 8, 9)",
		);
		await userEvent.hover(links[1]!);
		expect(getComputedStyle(links[1]!).color).toBe("rgb(4, 5, 6)");
	});
});

describe("TagCloud chips, counts and weighting", () => {
	test("turns every tag into a chip from the cloud's root", () => {
		let list = mount({
			style: {
				"--ui-tag-cloud-link-border": "2px dashed rgb(1, 2, 3)",
				"--ui-tag-cloud-link-radius": "6px",
				"--ui-tag-cloud-link-padding": "3px 7px",
				"--ui-tag-cloud-link-bg": "rgb(4, 5, 6)",
			},
		});
		let link = getComputedStyle(list.querySelector("a")!);
		expect(link.borderTopWidth).toBe("2px");
		expect(link.borderTopStyle).toBe("dashed");
		expect(link.borderTopColor).toBe("rgb(1, 2, 3)");
		expect(link.borderTopLeftRadius).toBe("6px");
		expect(link.paddingTop).toBe("3px");
		expect(link.paddingLeft).toBe("7px");
		expect(link.backgroundColor).toBe("rgb(4, 5, 6)");
	});

	test("draws plain words with no chip by default", () => {
		let link = getComputedStyle(mount().querySelector("a")!);
		expect(link.borderTopStyle).toBe("none");
		expect(link.borderTopLeftRadius).toBe("0px");
		expect(link.paddingTop).toBe("0px");
		expect(link.backgroundColor).toBe("rgba(0, 0, 0, 0)");
	});

	test("hides the counts from sight and keeps them for screen readers", () => {
		let link = mount({ hideCounts: true }).querySelector<HTMLAnchorElement>(
			"a[href='/tags/caching']",
		)!;
		expect(link.querySelector("[data-slot=tag-cloud-count]")).toBeNull();
		expect(link.textContent).toBe("caching (13 posts)");
		expect(link.getBoundingClientRect().width).toBeGreaterThan(0);
	});

	test("sets every tag on one size without a range", () => {
		let list = mount({ unweighted: true });
		expect(new Set([...list.querySelectorAll("a")].map((link) => link.dataset.weight))).toEqual(
			new Set(["3"]),
		);
		expect(new Set(sizes(list)).size).toBe(1);
	});
});

describe("TagCloud steps", () => {
	/** Every tag link's inline font size, as the cloud wrote it. */
	function written(list: HTMLElement): string[] {
		return [...list.querySelectorAll("a")].map((link) => link.style.fontSize);
	}

	test("keeps five sizes by default", () => {
		expect(written(mount())).toEqual(["0.8125em", "0.9375em", "1.0625em", "1.5em"]);
	});

	test("two steps snap every tag to the lightest or the heaviest size", () => {
		let list = mount({ steps: 2 });
		expect([...list.querySelectorAll("a")].map((link) => link.dataset.weight)).toEqual([
			"1",
			"1",
			"2",
			"2",
		]);
		expect(written(list)).toEqual(["0.8125em", "0.8125em", "1.5em", "1.5em"]);
	});

	test("many steps approach a continuous scale over the same range", () => {
		let list = mount({
			steps: 100,
			tags: [
				{ label: "a", href: "/a", count: 1 },
				{ label: "b", href: "/b", count: 2 },
				{ label: "c", href: "/c", count: 3 },
				{ label: "d", href: "/d", count: 40 },
			],
		});
		let rendered = written(list).map((size) => parseFloat(size));
		expect(new Set(rendered).size).toBe(4);
		expect(rendered[0]).toBe(0.8125);
		expect(rendered[1]! - rendered[0]!).toBeLessThan(0.05);
		expect(rendered[3]).toBe(1.5);
	});
});

/** Rewrites every rule styling `element` from its own serialized text, as hydration adopts them. */
function reinsertRules(element: Element): void {
	for (let sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) {
		for (let index = 0; index < sheet.cssRules.length; index++) {
			let text = sheet.cssRules[index]!.cssText;
			if (![...element.classList].some((name) => text.includes(`.${name}`))) continue;
			sheet.deleteRule(index);
			sheet.insertRule(text, index);
		}
	}
}

describe("TagCloud spacing", () => {
	test("keeps its tags apart once its server styles are adopted by script", () => {
		let list = mount({ mix: [maxIs("28rem")] });
		reinsertRules(list);
		expect(getComputedStyle(list).columnGap).toBe("12px");
		expect(getComputedStyle(list).rowGap).toBe("6px");
	});
});
