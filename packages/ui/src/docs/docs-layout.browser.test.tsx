/**
 * Tests for {@link DocsLayout} in a real browser at the widths a reader brings: the drawer and
 * the sticky bar on a phone, the docked sidebar from the dock width, the heading rail from
 * 75rem, no sideways scroll at 320px, and jumped-to headings clearing the sticky chrome.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { DocsLayout } from "./docs-layout.js";

let mounted: RenderResult | undefined;

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.innerHTML = "";
	await page.viewport(1280, 800);
});

/** Four headings, enough to earn the rail and the bar's list. */
const TOC = ["Install", "Configure", "Deploy", "Troubleshoot"].map((text) => ({
	id: text.toLowerCase(),
	text,
	level: 2,
}));

/** What a test changes about the shell: the layout's own props plus the pieces it writes. */
interface LayoutOptions extends Partial<DocsLayout.Props> {
	children?: JSX.Element;
	footer?: JSX.Element;
	main?: boolean;
	/** What the rail holds below the outline, such as a card. */
	rail?: JSX.Element;
}

/** Mounts the shell with a long article and a plain sidebar under a 64px sticky header. */
function mountLayout(options: LayoutOptions = {}) {
	let { children, footer, main, rail, ...props } = options;
	let nav = (
		<nav aria-label="Documentation">
			<a href="/docs/install">Install</a>
		</nav>
	);
	mounted = render(
		<DocsLayout stickyTop="4rem" toc={TOC} {...props}>
			<DocsLayout.Header>
				<div style="block-size: 64px">Site header</div>
			</DocsLayout.Header>
			<DocsLayout.Shell>
				<DocsLayout.Sidebar>{nav}</DocsLayout.Sidebar>
				<DocsLayout.Content>
					<DocsLayout.Bar>
						<DocsLayout.Menu>Menu</DocsLayout.Menu>
						<DocsLayout.BarOutline>On this page</DocsLayout.BarOutline>
					</DocsLayout.Bar>
					<DocsLayout.Article main={main}>
						{children ?? (
							<>
								<h1>Install the CLI</h1>
								{TOC.map((item) => (
									<section key={item.id}>
										<h2 id={item.id}>{item.text}</h2>
										<p style="block-size: 700px">Body</p>
									</section>
								))}
								<pre>
									npx some-really-long-command
									--with-a-flag-that-goes-on-and-on-and-on-past-the-edge
								</pre>
							</>
						)}
					</DocsLayout.Article>
				</DocsLayout.Content>
				<DocsLayout.Rail>
					<DocsLayout.Outline>On this page</DocsLayout.Outline>
					{rail}
				</DocsLayout.Rail>
				{footer ? <DocsLayout.Footer>{footer}</DocsLayout.Footer> : null}
			</DocsLayout.Shell>
			<DocsLayout.Drawer aria-label="Documentation">
				<DocsLayout.DrawerHeader>
					<DocsLayout.DrawerTitle>Documentation</DocsLayout.DrawerTitle>
					<DocsLayout.DrawerClose aria-label="Close menu" />
				</DocsLayout.DrawerHeader>
				<DocsLayout.DrawerContent>{nav}</DocsLayout.DrawerContent>
			</DocsLayout.Drawer>
		</DocsLayout>,
	);
}

/** Whether `selector`'s element renders a box. */
function shown(selector: string): boolean {
	return document.querySelector(selector)?.checkVisibility() ?? false;
}

describe("DocsLayout", () => {
	test("on a phone: bar with the menu button and headings, no docked columns", async () => {
		await page.viewport(375, 800);
		mountLayout();
		expect(shown('[data-slot="docs-sidebar"]')).toBe(false);
		expect(shown('[data-slot="docs-rail"]')).toBe(false);
		expect(shown('[data-slot="docs-bar"]')).toBe(true);
		expect(shown('[data-slot="docs-bar"] [data-toc="bar"]')).toBe(true);
		expect(document.querySelector('[data-slot="docs-bar"] button')!.textContent).toContain("Menu");
	});

	test("the drawer opens from the bar and has a visible close button", async () => {
		await page.viewport(375, 800);
		mountLayout();
		let drawer = document.querySelector<HTMLDialogElement>("dialog#docs-drawer")!;
		document.querySelector<HTMLButtonElement>('[data-slot="docs-bar"] button')!.click();
		expect(drawer.open).toBe(true);
		let close = drawer.querySelector<HTMLButtonElement>('button[aria-label="Close menu"]')!;
		expect(close.checkVisibility()).toBe(true);
		close.click();
		expect(drawer.open).toBe(false);
	});

	test("docks the sidebar from the dock width and keeps the bar for the headings", async () => {
		await page.viewport(1100, 800);
		mountLayout();
		expect(shown('[data-slot="docs-sidebar"]')).toBe(true);
		expect(shown('[data-slot="docs-bar"]')).toBe(true);
		expect(document.querySelector('[data-slot="docs-bar"] button')!.checkVisibility()).toBe(false);
		expect(shown('[data-slot="docs-rail"]')).toBe(false);
	});

	test("draws the rail from 75rem and hides the bar", async () => {
		await page.viewport(1280, 800);
		mountLayout();
		expect(shown('[data-slot="docs-rail"]')).toBe(true);
		expect(shown('[data-slot="docs-bar"]')).toBe(false);
	});

	test("passes a wheel past the rail's end on to the page", async () => {
		await page.viewport(1280, 800);
		mountLayout();
		let rail = document.querySelector<HTMLElement>('[data-slot="docs-rail"]')!;
		expect(getComputedStyle(rail).overscrollBehaviorY).toBe("auto");
	});

	test("hides the bar when docked on a page with too few headings", async () => {
		await page.viewport(1100, 800);
		mountLayout({ toc: TOC.slice(0, 1) });
		expect(shown('[data-slot="docs-bar"]')).toBe(false);
		expect(document.querySelector('[data-slot="docs-rail"]')).toBeNull();
	});

	test("docks from 48rem when dock is md", async () => {
		await page.viewport(800, 800);
		mountLayout({ dock: "md" });
		expect(shown('[data-slot="docs-sidebar"]')).toBe(true);
	});

	test("fills its parent's width inside a centred flex parent", async () => {
		await page.viewport(1920, 900);
		mountLayout();

		let layout = document.querySelector<HTMLElement>('[data-slot="docs-layout"]')!;
		let parent = layout.parentElement!;
		parent.style.cssText = "display: flex; flex-direction: column; align-items: center";

		expect(Math.round(layout.getBoundingClientRect().width)).toBe(parent.clientWidth);
	});

	test("caps running text at the prose measure while code fills the column", async () => {
		await page.viewport(1440, 900);
		mountLayout({
			children: (
				<>
					<p id="prose">{"A long paragraph of documentation prose. ".repeat(20)}</p>
					<pre id="code">{"let wide = true;"}</pre>
				</>
			),
		});

		let article = document.querySelector<HTMLElement>('[data-slot="docs-article"]')!;
		let prose = document.getElementById("prose")!;
		let code = document.getElementById("code")!;
		let probe = document.createElement("span");
		probe.textContent = "0".repeat(66);
		probe.style.font = getComputedStyle(prose).font;
		probe.style.position = "absolute";
		document.body.appendChild(probe);
		let sixtySixCh = probe.getBoundingClientRect().width;
		probe.remove();

		expect(prose.getBoundingClientRect().width).toBeCloseTo(sixtySixCh, 0);
		expect(code.getBoundingClientRect().width).toBeCloseTo(article.clientWidth, 0);
		expect(code.getBoundingClientRect().width).toBeGreaterThan(sixtySixCh + 50);
	});

	test("lets a figure's own lists fill it while its caption keeps the measure", async () => {
		await page.viewport(1440, 900);
		mountLayout({
			proseMeasure: "30ch",
			children: (
				<figure style="margin: 0">
					<ul id="drawn">
						<li>A drawn row</li>
					</ul>
					<figcaption id="caption">{"What the drawing shows. ".repeat(20)}</figcaption>
				</figure>
			),
		});
		let width = (selector: string) =>
			document.querySelector(selector)!.getBoundingClientRect().width;

		expect(width("#drawn")).toBeCloseTo(width("figure"), 0);
		expect(width("#caption")).toBeLessThan(width("figure") / 2);
	});

	test("never scrolls sideways at 320px", async () => {
		await page.viewport(320, 640);
		mountLayout();
		let root = document.documentElement;
		expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
	});

	test("a jumped-to heading lands below the header and the bar", async () => {
		await page.viewport(375, 800);
		mountLayout();
		document.getElementById("deploy")!.scrollIntoView();
		let top = document.getElementById("deploy")!.getBoundingClientRect().top;
		let bar = document.querySelector('[data-slot="docs-bar"]')!.getBoundingClientRect();
		expect(top).toBeGreaterThanOrEqual(bar.bottom);
	});

	test("lays out a shell with only the article, with no empty columns", async () => {
		await page.viewport(1440, 900);
		mounted = render(
			<DocsLayout>
				<DocsLayout.Shell>
					<DocsLayout.Content>
						<DocsLayout.Article>
							<p id="alone">Body</p>
						</DocsLayout.Article>
					</DocsLayout.Content>
				</DocsLayout.Shell>
			</DocsLayout>,
		);
		let shell = document.querySelector<HTMLElement>('[data-slot="docs-shell"]')!;

		expect(getComputedStyle(shell).gridTemplateColumns.split(" ")).toHaveLength(1);
		expect(document.querySelector('[data-slot="docs-sidebar"]')).toBeNull();
		expect(document.querySelector('[data-slot="docs-rail"]')).toBeNull();
	});

	test("draws an article alone as the main landmark with context defaults", () => {
		mounted = render(
			<DocsLayout.Article>
				<p>Body</p>
			</DocsLayout.Article>,
		);
		expect(document.querySelector('main[data-slot="docs-article"]')).not.toBeNull();
	});

	test("the article is the main landmark unless the app draws its own", () => {
		mountLayout();
		expect(document.querySelector('main[data-slot="docs-article"]')).not.toBeNull();
		mounted?.cleanup();
		mountLayout({ main: false });
		expect(document.querySelector("main")).toBeNull();
	});
});

/** Mounts the shell with an edge-to-edge body, a footer and an article `height` pixels tall. */
function mountWithFooter(height: number, props: LayoutOptions = {}) {
	document.body.style.margin = "0";
	mountLayout({
		footer: (
			<footer data-testid="footer" style="block-size: 160px">
				Written by someone
			</footer>
		),
		children: (
			<>
				<h1>Install the CLI</h1>
				{TOC.map((item) => (
					<section key={item.id}>
						<h2 id={item.id}>{item.text}</h2>
						<p style={`block-size: ${height / TOC.length}px`}>Body</p>
					</section>
				))}
			</>
		),
		...props,
	});
}

/** The rendered box of `selector`'s element. */
function rect(selector: string): DOMRect {
	return document.querySelector(selector)!.getBoundingClientRect();
}

/** Scrolls the document to `top` and lets sticky positioning settle. */
async function scrollTo(top: number) {
	window.scrollTo(0, top);
	await new Promise(requestAnimationFrame);
}

describe("DocsLayout with a footer", () => {
	afterEach(() => {
		document.body.style.margin = "";
	});

	for (let width of [1024, 1280, 1440, 1920]) {
		test(`pins the sidebar from the header to the viewport's foot at ${width}px`, async () => {
			await page.viewport(width, 800);
			mountWithFooter(4000);
			let end = document.documentElement.scrollHeight - window.innerHeight;

			for (let top of [0, end / 2, end]) {
				await scrollTo(top);
				let sidebar = rect('[data-slot="docs-sidebar"]');
				expect(sidebar.top).toBeCloseTo(64, 0);
				expect(sidebar.bottom).toBeCloseTo(window.innerHeight, 0);
			}
		});
	}

	test("keeps the sidebar full height on a page shorter than the viewport", async () => {
		await page.viewport(1440, 900);
		mountWithFooter(200);
		let sidebar = rect('[data-slot="docs-sidebar"]');
		expect(sidebar.top).toBeCloseTo(64, 0);
		expect(sidebar.bottom).toBeCloseTo(window.innerHeight, 0);
	});

	test("confines the footer to the article and rail columns, never under the sidebar", async () => {
		await page.viewport(1440, 900);
		mountWithFooter(4000);
		await scrollTo(document.documentElement.scrollHeight);
		let sidebar = rect('[data-slot="docs-sidebar"]');
		let article = rect('[data-slot="docs-article"]');
		let rail = rect('[data-slot="docs-rail"]');
		let footer = rect('[data-testid="footer"]');

		expect(footer.left).toBeGreaterThan(sidebar.right);
		expect(footer.left).toBeCloseTo(article.left, 0);
		expect(footer.right).toBeCloseTo(rail.right, 0);
		expect(footer.top).toBeGreaterThanOrEqual(rail.bottom);
		expect(sidebar.bottom).toBeCloseTo(window.innerHeight, 0);
	});

	test("lifts a rail taller than the viewport off the footer at the page's end", async () => {
		await page.viewport(1440, 900);
		mountWithFooter(4000, { rail: <div style="block-size: 1200px">Sponsor</div> });
		await scrollTo(document.documentElement.scrollHeight);
		let rail = rect('[data-slot="docs-rail"]');
		let footer = rect('[data-testid="footer"]');

		expect(footer.top).toBeGreaterThanOrEqual(rail.bottom);
	});

	test("spans the article column when docked without a rail", async () => {
		await page.viewport(1100, 800);
		mountWithFooter(2000);
		let sidebar = rect('[data-slot="docs-sidebar"]');
		let article = rect('[data-slot="docs-article"]');
		let footer = rect('[data-testid="footer"]');

		expect(footer.left).toBeGreaterThan(sidebar.right);
		expect(footer.left).toBeCloseTo(article.left, 0);
		expect(footer.top).toBeGreaterThanOrEqual(article.bottom);
	});

	for (let width of [375, 768]) {
		test(`closes the page under the article without sideways scroll at ${width}px`, async () => {
			await page.viewport(width, 800);
			mountWithFooter(2000);
			let article = rect('[data-slot="docs-article"]');
			let footer = rect('[data-testid="footer"]');
			let root = document.documentElement;

			expect(shown('[data-slot="docs-sidebar"]')).toBe(false);
			expect(footer.top).toBeGreaterThanOrEqual(article.bottom);
			expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
		});
	}
});
