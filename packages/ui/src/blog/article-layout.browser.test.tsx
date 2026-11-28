/**
 * Holds `ArticleLayout` to its contract in a real browser: on a phone the outline is a sticky
 * bar between the header and the body with no rail; on a desktop it is a sticky rail beside
 * the body with no bar; without an outline the article is one centred reading column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterAll, afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { ArticleLayout } from "./article-layout.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** The body's three sections, as the outline lists them. */
const OUTLINE = [
	{ id: "setup", text: "Setup", level: 2 },
	{ id: "first-run", text: "First run", level: 2 },
	{ id: "flags", text: "Flags", level: 3 },
];

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
	scrollTo(0, 0);
});

afterAll(async () => {
	await page.viewport(1280, 900);
});

/** Mounts an article with each region marked. */
function mount(props: Partial<ArticleLayout.Props> = {}) {
	mounted = render(
		<ArticleLayout
			header={<h1 data-region="title">A long post</h1>}
			footer={<p data-region="end">The end</p>}
			outline={OUTLINE}
			{...props}
		>
			{OUTLINE.map((item) => (
				<section key={item.id}>
					<h2 id={item.id}>{item.text}</h2>
					<p style="block-size: 900px; margin: 0">Body</p>
				</section>
			))}
		</ArticleLayout>,
	);
	let root = mounted.container;
	let region = (name: string) => root.querySelector<HTMLElement>(`[data-region="${name}"]`);
	let slot = (name: string) =>
		root.querySelector<HTMLElement>(`[data-slot="article-layout-${name}"]`);
	return { region, slot };
}

/** Whether an element takes up room on the page. */
function shown(element: HTMLElement | null): boolean {
	return element !== null && element.getBoundingClientRect().height > 0;
}

describe("ArticleLayout", () => {
	test("folds the outline into a sticky bar between the header and the body on a phone", async () => {
		await page.viewport(375, 800);
		let { region, slot } = mount();
		let bar = slot("bar")!;
		expect(shown(bar)).toBe(true);
		expect(bar.querySelector("[data-toc='bar']")).not.toBeNull();
		expect(getComputedStyle(bar).position).toBe("sticky");
		expect(shown(slot("rail"))).toBe(false);
		expect(region("title")!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			bar.getBoundingClientRect().top,
		);
		expect(bar.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			slot("body")!.getBoundingClientRect().top,
		);
		expect(slot("body")!.getBoundingClientRect().width).toBeLessThanOrEqual(375);
	});

	test("keeps the bar on screen as the body scrolls past", async () => {
		await page.viewport(375, 800);
		let { slot } = mount({ stickyTop: "48px" });
		scrollTo(0, 1500);
		expect(slot("bar")!.getBoundingClientRect().top).toBeCloseTo(48, 0);
	});

	test("puts the outline in a sticky rail beside the body on a desktop", async () => {
		await page.viewport(1280, 900);
		let { region, slot } = mount();
		let rail = slot("rail")!;
		expect(shown(slot("bar"))).toBe(false);
		expect(shown(rail)).toBe(true);
		expect(rail.querySelector("[data-toc='rail']")).not.toBeNull();
		expect(getComputedStyle(rail).position).toBe("sticky");
		let body = slot("body")!.getBoundingClientRect();
		expect(rail.getBoundingClientRect().left).toBeGreaterThan(body.right);
		expect(body.width).toBeLessThanOrEqual(42 * 16);
		let title = region("title")!.getBoundingClientRect().top;
		expect(rail.getBoundingClientRect().top).toBeGreaterThanOrEqual(title);
		expect(rail.getBoundingClientRect().top).toBeLessThanOrEqual(title + 24);
	});

	test("decides by its own width, so a narrow page column gets the bar on a desktop", async () => {
		await page.viewport(1280, 900);
		let host = document.createElement("div");
		host.style.width = "600px";
		document.body.appendChild(host);
		mounted = render(
			<ArticleLayout header={<h1>Post</h1>} outline={OUTLINE}>
				<p>Body</p>
			</ArticleLayout>,
			{ container: host },
		);
		expect(shown(host.querySelector('[data-slot="article-layout-bar"]'))).toBe(true);
		expect(shown(host.querySelector('[data-slot="article-layout-rail"]'))).toBe(false);
	});

	test("spans a full header across the column and the rail, with the rail below it", async () => {
		await page.viewport(1280, 900);
		let { region, slot } = mount({ headerSpan: "full" });
		let header = slot("header")!.getBoundingClientRect();
		let rail = slot("rail")!.getBoundingClientRect();
		expect(header.right).toBeGreaterThanOrEqual(rail.right - 1);
		expect(rail.top).toBeGreaterThanOrEqual(region("title")!.getBoundingClientRect().bottom);
	});

	test("draws extra rail content under the outline", async () => {
		await page.viewport(1280, 900);
		let { region, slot } = mount({ rail: <p data-region="terms">Terms</p> });
		let toc = slot("rail")!.querySelector("[data-toc='rail']")!.getBoundingClientRect();
		expect(region("terms")!.getBoundingClientRect().top).toBeGreaterThanOrEqual(toc.bottom);
	});

	test("draws a centred reading column with neither bar nor rail without an outline", async () => {
		await page.viewport(1280, 900);
		let { slot } = mount({ outline: [] });
		expect(slot("bar")).toBeNull();
		expect(slot("rail")).toBeNull();
		let main = slot("main")!.getBoundingClientRect();
		expect(main.width).toBe(42 * 16);
		expect(Math.abs(main.left - (1280 - main.right))).toBeLessThanOrEqual(1);
	});

	test("draws no outline under its minimum", async () => {
		await page.viewport(1280, 900);
		let { slot } = mount({ outline: OUTLINE.slice(0, 1) });
		expect(slot("bar")).toBeNull();
		expect(slot("rail")).toBeNull();
	});

	test("wraps the header and footer in their landmarks, footer after the body", async () => {
		await page.viewport(1280, 900);
		let { region, slot } = mount();
		expect(region("title")!.closest("header")).toBe(slot("header"));
		expect(region("end")!.closest("footer")).toBe(slot("footer"));
		expect(slot("footer")!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			slot("body")!.getBoundingClientRect().bottom,
		);
	});

	test("stops a jumped-to heading clear of the bar on a phone", async () => {
		await page.viewport(375, 800);
		let { slot } = mount({ stickyTop: "48px" });
		let heading = slot("body")!.querySelector("h2")!;
		expect(getComputedStyle(heading).scrollMarginTop).toBe(`${48 + 44 + 16}px`);
	});

	test("names the narrow bar by barLabel and the rail by outlineLabel", async () => {
		await page.viewport(1280, 900);
		let { slot } = mount({ outlineLabel: "In this essay", barLabel: "Contents" });
		expect(slot("bar")!.textContent).toContain("Contents");
		expect(slot("bar")!.textContent).not.toContain("In this essay");
		expect(slot("rail")!.querySelector("nav")?.getAttribute("aria-label")).toBe("In this essay");
	});

	test("names the bar by outlineLabel when no barLabel is given", async () => {
		let { slot } = mount({ outlineLabel: "In this essay" });
		expect(slot("bar")!.textContent).toContain("In this essay");
	});

	test("a caller's data-slot wins on the root", async () => {
		mount({ "data-slot": "essay" } as Partial<ArticleLayout.Props>);
		expect(mounted!.container.firstElementChild?.getAttribute("data-slot")).toBe("essay");
	});
});
