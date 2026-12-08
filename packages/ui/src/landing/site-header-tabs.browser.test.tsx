/**
 * Lays {@link SiteHeader.Tabs} out in a real browser: on a desk the sections sit in one equal
 * row under the bar, each over a bar of its colour that fills on hover and on the current
 * section; on a phone they fold into a native disclosure holding the search and a grid of tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";

import { SiteHeader } from "./site-header.js";

/** Concrete section colours, standing in for the ones an app keys its sections by. */
const SECTIONS = [
	{ key: "A", label: "Records", href: "/records", color: "rgb(200, 40, 30)" },
	{ key: "B", label: "Photographs", href: "/photographs", color: "rgb(30, 90, 200)" },
	{ key: "C", label: "Keys", href: "/keys", color: "rgb(20, 140, 70)" },
] as const;

/** Mounts a header with section tabs in a host `width` pixels wide, `withNav` adding links. */
function mount(width: number, { withNav = false } = {}): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	host.style.setProperty("--ui-brand-fg-on-solid", "rgb(255, 255, 255)");
	document.body.appendChild(host);
	render(
		<SiteHeader>
			<SiteHeader.Brand>
				<a href="/">Curio</a>
			</SiteHeader.Brand>
			{withNav ? (
				<SiteHeader.Nav>
					<SiteHeader.Link href="/about">About</SiteHeader.Link>
				</SiteHeader.Nav>
			) : null}
			<SiteHeader.Tabs aria-label="Drawers">
				<SiteHeader.TabsSummary>Open the drawers</SiteHeader.TabsSummary>
				<SiteHeader.TabsSearch>
					<form role="search">
						<input type="search" aria-label="Search" />
					</form>
				</SiteHeader.TabsSearch>
				{SECTIONS.map((section) => (
					<SiteHeader.Tab
						href={section.href}
						color={section.color}
						aria-current={section.key === "B" ? "page" : undefined}
					>
						<SiteHeader.TabKey>{section.key}</SiteHeader.TabKey>
						{section.label}
					</SiteHeader.Tab>
				))}
			</SiteHeader.Tabs>
		</SiteHeader>,
		{ container: host },
	);
	return host;
}

/** The element matching `selector` inside `root`, failing the test when it is missing. */
function find<T extends Element = HTMLElement>(root: Element, selector: string): T {
	let element = root.querySelector<T>(selector);
	if (!element) throw new Error(`missing ${selector}`);
	return element;
}

/** The row's tab links, left to right. */
function rowTabs(host: HTMLElement): HTMLAnchorElement[] {
	return [
		...host.querySelectorAll<HTMLAnchorElement>(
			'[data-slot="site-header-tabs-row"] [data-slot="site-header-tab"]',
		),
	];
}

/** Waits out the fill's transition, so computed styles read its end state. */
function finishTransitions() {
	for (let animation of document.getAnimations()) animation.finish();
}

afterEach(async () => {
	document.body.replaceChildren();
	await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

describe("SiteHeader.Tabs on a desk", () => {
	test("sets the sections in one row of equal tabs under the bar", async () => {
		await page.viewport(1280, 800);
		let host = mount(1280);
		let row = find(host, '[data-slot="site-header-tabs-row"]');
		let bar = find(host, '[data-slot="site-header-row"]');

		expect(getComputedStyle(row).display).toBe("grid");
		expect(row.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			bar.getBoundingClientRect().bottom,
		);
		let widths = rowTabs(host).map((tab) => Math.round(tab.getBoundingClientRect().width));
		expect(widths).toHaveLength(3);
		expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
		expect(getComputedStyle(find(host, '[data-slot="site-header-tabs-menu"]')).display).toBe(
			"none",
		);
	});

	test("draws a bar of each tab's colour and fills the current one", async () => {
		await page.viewport(1280, 800);
		let host = mount(1280);
		let [records, photographs] = rowTabs(host);

		expect(getComputedStyle(records!).backgroundImage).toContain("rgb(200, 40, 30)");
		expect(getComputedStyle(records!).backgroundSize).toBe("100% 4px");
		expect(getComputedStyle(photographs!).backgroundImage).toContain("rgb(30, 90, 200)");
		expect(getComputedStyle(photographs!).backgroundSize).toBe("100% 100%");
		expect(getComputedStyle(photographs!).color).toBe("rgb(255, 255, 255)");
	});

	test("fills a tab under the pointer", async () => {
		await page.viewport(1280, 800);
		let host = mount(1280);
		let [records] = rowTabs(host);

		await userEvent.hover(records!);
		finishTransitions();
		expect(getComputedStyle(records!).backgroundSize).toBe("100% 100%");
	});

	test("sets each key above its label", async () => {
		await page.viewport(1280, 800);
		let host = mount(1280);
		let tab = rowTabs(host)[0]!;
		let key = find(tab, '[data-slot="site-header-tab-key"]');

		expect(getComputedStyle(tab).flexDirection).toBe("column");
		expect(key.getBoundingClientRect().height).toBeLessThan(tab.getBoundingClientRect().height / 2);
	});

	test("keeps the fill instant when motion is reduced", async () => {
		await cdp().send("Emulation.setEmulatedMedia", {
			features: [{ name: "prefers-reduced-motion", value: "reduce" }],
		});
		await page.viewport(1280, 800);
		let host = mount(1280);

		expect(getComputedStyle(rowTabs(host)[0]!).transitionDuration).toBe("0s");
	});
});

describe("SiteHeader.Tabs on a phone", () => {
	test("folds the sections into a disclosure and drops the menu button", async () => {
		await page.viewport(375, 800);
		let host = mount(375);
		let menu = find<HTMLDetailsElement>(host, '[data-slot="site-header-tabs-menu"]');
		let header = find(host, '[data-slot="site-header"]');

		expect(getComputedStyle(find(host, '[data-slot="site-header-tabs-row"]')).display).toBe("none");
		expect(getComputedStyle(menu).display).toBe("block");
		expect(menu.open).toBe(false);
		expect(getComputedStyle(find(host, '[data-slot="site-header-menu-button"]')).display).toBe(
			"none",
		);
		expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
		expect(
			Math.round(
				find(host, '[data-slot="site-header-tabs-summary"]').getBoundingClientRect().height,
			),
		).toBeGreaterThanOrEqual(44);
	});

	test("keeps the menu button when the header also has navigation", async () => {
		await page.viewport(375, 800);
		let host = mount(375, { withNav: true });

		expect(getComputedStyle(find(host, '[data-slot="site-header-menu-button"]')).display).not.toBe(
			"none",
		);
	});

	test("opens onto the search and a grid of tiles, the current one filled", async () => {
		await page.viewport(375, 800);
		let host = mount(375);
		let menu = find<HTMLDetailsElement>(host, '[data-slot="site-header-tabs-menu"]');

		find(host, '[data-slot="site-header-tabs-summary"]').click();
		expect(menu.open).toBe(true);

		let search = find(menu, '[data-slot="site-header-tabs-search"]');
		let tiles = [...menu.querySelectorAll<HTMLElement>('[data-slot="site-header-tab"]')];
		expect(tiles).toHaveLength(3);
		expect(search.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			tiles[0]!.getBoundingClientRect().top,
		);
		expect(tiles[1]!.getBoundingClientRect().top).toBe(tiles[0]!.getBoundingClientRect().top);
		for (let tile of tiles) {
			expect(Math.round(tile.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
		}
		expect(getComputedStyle(tiles[1]!).backgroundColor).toBe("rgb(30, 90, 200)");
		let chip = find(tiles[0]!, '[data-slot="site-header-tab-key"]');
		expect(getComputedStyle(chip).backgroundColor).toBe("rgb(200, 40, 30)");
		expect(chip.getBoundingClientRect().right).toBeLessThan(
			tiles[0]!.getBoundingClientRect().left + 48,
		);
	});

	test("renders each tab once per surface and never in the sheet", async () => {
		await page.viewport(375, 800);
		let host = mount(375, { withNav: true });
		let sheet = find(host, '[data-slot="site-header-sheet"]');

		expect(sheet.querySelector('[data-slot="site-header-tab"]')).toBeNull();
		expect(host.querySelectorAll('[data-slot="site-header-tabs"]')).toHaveLength(1);
		expect(host.querySelectorAll('[data-slot="site-header-tabs-search"]')).toHaveLength(1);
		expect(host.querySelectorAll('[data-slot="site-header-brand"]')).toHaveLength(2);
	});
});
