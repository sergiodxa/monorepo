/**
 * Tests the documentation shell against the real layout engine: at every width a reader
 * meets it the page never scrolls sideways, and the page's headings are always one tap away,
 * as a rail beside the prose or as a sticky bar under the header. The tree's closing contact
 * link lines up with the page links above it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import type { NavTree } from "~/app/services/navigation-tree";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** The header reads the platform from the request on the server; a browser has none. */
vi.doMock("@sdxc/user-agent/helpers", () => ({ isApplePlatform: () => true }));

/** The search dialog's results frame needs the page runtime; the closed dialog draws nothing. */
vi.doMock("remix/component", async (importOriginal) => ({
	...(await importOriginal<typeof import("remix/component")>()),
	Frame: () => () => null,
}));

const { default: DocsLayout } = await import("~/resources/layouts/docs");

/** A tree shaped like the component catalogue's, which is where the header crowded first. */
const TREE: NavTree = {
	label: "@sdxc/ui",
	href: "/pkg/ui",
	sections: [
		{
			title: "Components",
			entries: [
				{ title: "Announcement chip", href: "/pkg/ui/components/announcement-chip" },
				{ title: "Bento", href: "/pkg/ui/components/bento" },
			],
			groups: [],
		},
		{
			title: "Docs",
			entries: [{ title: "Callout", href: "/pkg/ui/components/callout" }],
			groups: [],
		},
	],
};

/** Every width the shell is checked at, spanning the drawer, the docked tree and the rail. */
const WIDTHS = [320, 375, 414, 600, 768, 900, 1024, 1199, 1200, 1280, 1390, 1440, 1600, 1920];

/** The widths below the rail's breakpoint, where the headings fold into the sticky bar. */
const BAR_WIDTHS = [320, 375, 768, 1024, 1199];

/** The page's headings, one with a title long enough to need truncating in the bar. */
const ANCHORS = [
	{ id: "usage", text: "Usage", level: 2 },
	{ id: "props", text: "Props, and every variant a long section heading can describe", level: 2 },
	{ id: "slots", text: "Slots", level: 3 },
];

let mounted: RenderResult | undefined;

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	window.scrollTo(0, 0);
	await page.viewport(414, 896);
});

/**
 * Mounts a component page as `/pkg/ui/components/*` draws it: a long trail, an in-page rail, a scrolling
 * preview wider than the prose, and inline code with no break point, each of which once
 * pushed the page wider than the screen.
 */
function mountComponentPage() {
	mounted = render(
		<DocsLayout tree={TREE} activePath="/pkg/ui/components/bento" anchors={ANCHORS}>
			<h1>Bento</h1>
			<p>
				Configure it with{" "}
				<code>serviceProviderConfig(options:Discovery.ServiceProviderConfigOptions)</code>, a name
				longer than a phone is wide.
			</p>
			{ANCHORS.map((anchor) => (
				<h2 key={anchor.id} id={anchor.id} style={{ marginBlock: "40rem" }}>
					{anchor.text}
				</h2>
			))}
			<div style={{ overflowX: "auto" }}>
				<div style={{ inlineSize: "60rem" }}>A preview wider than the prose, which scrolls.</div>
			</div>
		</DocsLayout>,
	);
}

/** The phone bar the headings fold into. */
function bar(): HTMLDetailsElement {
	return mounted!.$('details[data-toc="bar"]') as HTMLDetailsElement;
}

/** The sticky strip under the site header that holds the drawer button and the bar. */
function strip(): HTMLElement {
	return mounted!.$('[data-slot="docs-bar"]') as HTMLElement;
}

/** The in-page list a reader can see, or `undefined` while none is drawn. */
function visibleOutline(): HTMLElement | undefined {
	let navs = [...mounted!.$$('nav[aria-label="On this page"]')] as HTMLElement[];
	return navs.find((nav) => nav.getBoundingClientRect().height > 0 && !nav.closest("details"));
}

/** How far the page reaches past the viewport's inline end, which is zero when it fits. */
function horizontalOverflow(): number {
	return document.documentElement.scrollWidth - window.innerWidth;
}

describe("DocsLayout", () => {
	test.each(WIDTHS)("fits a %ipx viewport without scrolling sideways", async (width) => {
		await page.viewport(width, 900);
		mountComponentPage();

		expect(horizontalOverflow()).toBeLessThanOrEqual(0);
	});

	test("drops the search shortcut hint on a phone", async () => {
		await page.viewport(320, 900);
		mountComponentPage();

		let hint = mounted!.$("header kbd") as HTMLElement;

		expect(getComputedStyle(hint).display).toBe("none");
	});

	test("keeps the in-page rail inside the viewport once it is drawn", async () => {
		await page.viewport(1280, 900);
		mountComponentPage();

		let rail = visibleOutline();

		expect(rail?.closest("details")).toBeNull();
		expect(rail!.getBoundingClientRect().width).toBeGreaterThan(0);
		expect(rail!.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
		expect(bar().getBoundingClientRect().height).toBe(0);
	});

	test.each(BAR_WIDTHS)(
		"folds the headings into a bar aligned with the prose on a %ipx screen",
		async (width) => {
			await page.viewport(width, 900);
			mountComponentPage();

			let box = strip().getBoundingClientRect();

			expect(visibleOutline()).toBeUndefined();
			expect(box.height).toBeGreaterThanOrEqual(44);
			expect(box.left).toBeGreaterThanOrEqual(0);
			expect(box.right).toBeLessThanOrEqual(window.innerWidth);
		},
	);

	test("keeps the bar right under the site header while the page scrolls", async () => {
		await page.viewport(375, 900);
		mountComponentPage();

		window.scrollTo(0, 2000);
		let header = mounted!.$('[data-slot="docs-header"]') as HTMLElement;

		await expect.poll(() => strip().getBoundingClientRect().top).toBe(65);
		expect(header.getBoundingClientRect().bottom).toBe(65);
	});

	test.each([375, 1280])(
		"keeps the site header, and its search, on screen at %ipx",
		async (width) => {
			await page.viewport(width, 900);
			mountComponentPage();

			window.scrollTo(0, 3000);

			let header = mounted!.$('[data-slot="docs-header"]') as HTMLElement;
			await expect.poll(() => header.getBoundingClientRect().top).toBe(0);
			expect(header.querySelector("[data-search-trigger]")).not.toBeNull();
		},
	);

	test("gives the phone drawer a visible close button", async () => {
		await page.viewport(375, 900);
		mountComponentPage();

		let close = mounted!.$('dialog#docs-drawer button[aria-label="Close menu"]');

		expect(close).not.toBeNull();
	});

	test("ends a section's last page without stepping into the next section", async () => {
		await page.viewport(1280, 900);
		mountComponentPage();

		let pager = mounted!.$('nav[aria-label="Pagination"]') as HTMLElement;

		expect(pager.querySelector('a[href="/pkg/ui/components/announcement-chip"]')).not.toBeNull();
		expect(pager.querySelector('a[href="/pkg/ui/components/callout"]')).toBeNull();
	});

	test("closes the bar once a reader jumps to a heading, and clears the heading of it", async () => {
		await page.viewport(375, 900);
		mountComponentPage();
		let details = bar();
		details.open = true;

		(details.querySelector('a[href="#props"]') as HTMLAnchorElement).click();

		await expect.poll(() => details.open).toBe(false);
		await expect
			.poll(() => document.getElementById("props")!.getBoundingClientRect().top)
			.toBeGreaterThanOrEqual(strip().getBoundingClientRect().bottom);
	});

	test("glides to a jumped-to heading while a docs page is mounted", async () => {
		await page.viewport(1280, 900);
		mountComponentPage();

		expect(getComputedStyle(document.documentElement).scrollBehavior).toBe("smooth");
	});

	test("lines the sidebar's contact link up with the page links above it", async () => {
		await page.viewport(1280, 900);
		mountComponentPage();

		let visible = (selector: string) =>
			([...mounted!.$$(selector)] as HTMLElement[]).find(
				(element) => element.getBoundingClientRect().width > 0,
			)!;
		let link = visible('[data-docs-nav] a[href="/pkg/ui/components/bento"]');
		let contact = visible("[data-docs-contact]");
		let linkText =
			link.getBoundingClientRect().left + parseFloat(getComputedStyle(link).paddingLeft);

		expect(contact.querySelector('a[href="/docs/contact"]')).not.toBeNull();
		expect(contact.getBoundingClientRect().left).toBeCloseTo(linkText, 0);
	});

	test("shows the feedback thank-you at the top of the page a vote returns to", async () => {
		await page.viewport(375, 900);
		mounted = render(
			<DocsLayout tree={TREE} activePath="/pkg/ui/components/bento" feedback={{ sent: true }}>
				<h1>Bento</h1>
				<p style={{ blockSize: "200rem" }}>A long page.</p>
			</DocsLayout>,
		);

		let notice = mounted.$('[data-slot="callout"]') as HTMLElement;

		expect(notice.textContent).toContain("Thanks for the feedback");
		expect(notice.getBoundingClientRect().top).toBeLessThan(window.innerHeight);
		expect(notice.querySelector("a")!.getAttribute("href")).toBe(
			"/docs/contact?page=%2Fpkg%2Fui%2Fcomponents%2Fbento",
		);
	});

	test("writes the thank-you as one sentence, its contact link and full stop in line", async () => {
		await page.viewport(1280, 900);
		mounted = render(
			<DocsLayout tree={TREE} activePath="/pkg/ui/components/bento" feedback={{ sent: true }}>
				<h1>Bento</h1>
			</DocsLayout>,
		);

		let link = mounted.$('[data-slot="callout"] a') as HTMLElement;
		let sentence = document.createRange();
		sentence.selectNodeContents(link.parentElement!);
		let bottoms = [...sentence.getClientRects()].map((rect) => Math.round(rect.bottom));

		expect(link.parentElement!.textContent).toMatch(/^Thanks for the feedback\..*Contact us\.$/);
		expect(new Set(bottoms).size).toBe(1);
	});
});
