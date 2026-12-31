/**
 * Lays {@link SiteHeader} out in a real browser: the phone bar keeps the brand, the primary
 * action and a menu button that opens a full-screen sheet of 44px rows; the desktop bar
 * shows the links and opens a mega panel right under itself, all through native commands.
 * The parts are written once and draw on both surfaces.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, onTestFinished, test } from "vitest";
import { cdp, page } from "vitest/browser";

import { facing, rightToLeft } from "../test/direction.js";

import { SiteHeader } from "./site-header.js";

import "../reset.css";

/** A product group with three columns, the shape a mega panel is built for. */
function ProductGroup(_handle: Handle) {
	return () => (
		<SiteHeader.Group>
			<SiteHeader.GroupTrigger>Product</SiteHeader.GroupTrigger>
			<SiteHeader.Panel>
				<SiteHeader.Column>
					<SiteHeader.ColumnTitle>Monitor</SiteHeader.ColumnTitle>
					<SiteHeader.ColumnList>
						<SiteHeader.ColumnLink href="/uptime">
							Uptime
							<SiteHeader.ColumnLinkDescription>
								Probes from 12 regions
							</SiteHeader.ColumnLinkDescription>
						</SiteHeader.ColumnLink>
						<SiteHeader.ColumnLink href="/cron">
							Cron jobs
							<SiteHeader.ColumnLinkDescription>
								Heartbeats for schedules
							</SiteHeader.ColumnLinkDescription>
						</SiteHeader.ColumnLink>
					</SiteHeader.ColumnList>
				</SiteHeader.Column>
				<SiteHeader.Column>
					<SiteHeader.ColumnTitle>Respond</SiteHeader.ColumnTitle>
					<SiteHeader.ColumnList>
						<SiteHeader.ColumnLink href="/on-call">On-call</SiteHeader.ColumnLink>
						<SiteHeader.ColumnLink href="/incidents">Incidents</SiteHeader.ColumnLink>
					</SiteHeader.ColumnList>
				</SiteHeader.Column>
				<SiteHeader.Column>
					<SiteHeader.ColumnTitle>Share</SiteHeader.ColumnTitle>
					<SiteHeader.ColumnList>
						<SiteHeader.ColumnLink href="/status">Status pages</SiteHeader.ColumnLink>
					</SiteHeader.ColumnList>
				</SiteHeader.Column>
				<SiteHeader.PanelFooter href="/features">Browse all features</SiteHeader.PanelFooter>
			</SiteHeader.Panel>
		</SiteHeader.Group>
	);
}

/** Mounts a header in a host `width` pixels wide and returns the host. */
function mount(width: number, variant: SiteHeader.Variant = "bar"): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<SiteHeader variant={variant}>
			<SiteHeader.Brand>
				<a href="/" aria-label="Keel home">
					Keel
				</a>
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<ProductGroup />
				<SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link>
				<SiteHeader.Link href="/docs">Docs</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="/login">Log in</SiteHeader.Action>
				<SiteHeader.Action href="/signup" variant="primary">
					Start free
				</SiteHeader.Action>
			</SiteHeader.Actions>
		</SiteHeader>,
		{ container: host },
	);
	return host;
}

/** Resolves after the next frame, once a command's state change has styled, with every entry transition finished. */
async function frame(): Promise<void> {
	await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
	for (let animation of document.getAnimations()) {
		if (animation instanceof CSSTransition) animation.finish();
	}
}

/** The element matching `selector` inside `root`, failing the test when it is missing. */
function find<T extends Element = HTMLElement>(root: Element, selector: string): T {
	let element = root.querySelector<T>(selector);
	if (!element) throw new Error(`missing ${selector}`);
	return element;
}

afterEach(async () => {
	document.body.replaceChildren();
	await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

describe("SiteHeader on a phone", () => {
	test("keeps the brand, the primary action and a menu button within 375px", async () => {
		await page.viewport(375, 800);
		let host = mount(375);
		let header = find(host, '[data-slot="site-header"]');

		expect(getComputedStyle(find(host, '[data-slot="site-header-nav"]')).display).toBe("none");
		expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
		expect(find(host, '[data-slot="site-header-actions"]').textContent).toContain("Start free");

		let menu = find(host, '[data-slot="site-header-menu-button"]');
		expect(getComputedStyle(menu).display).not.toBe("none");
	});

	test("rounds the menu button like the page's buttons", async () => {
		await page.viewport(375, 800);
		let host = mount(375);
		host.style.setProperty("--ui-button-radius", "9999px");
		let menu = find(host, '[data-slot="site-header-menu-button"]');

		expect(getComputedStyle(menu).borderTopLeftRadius).toBe("9999px");
	});

	test("opens a full-screen sheet of 44px rows with the actions full width, and closes it", async () => {
		await page.viewport(375, 800);
		let host = mount(375);
		let sheet = find<HTMLDialogElement>(host, '[data-slot="site-header-sheet"]');

		find(host, '[data-slot="site-header-menu-button"]').click();
		await frame();

		expect(sheet.open).toBe(true);
		let box = sheet.getBoundingClientRect();
		expect(box.width).toBe(window.innerWidth);
		expect(box.height).toBe(window.innerHeight);

		for (let row of sheet.querySelectorAll<HTMLElement>("nav > ul > li > a, summary")) {
			expect(Math.round(row.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
		}

		find(sheet, "summary").click();
		await frame();
		for (let link of sheet.querySelectorAll<HTMLElement>("details a")) {
			expect(Math.round(link.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
		}

		let actions = find(sheet, '[data-slot="site-header-sheet-actions"]');
		let actionsBox = actions.getBoundingClientRect();
		for (let action of actions.querySelectorAll<HTMLElement>("a")) {
			expect(action.getBoundingClientRect().width).toBeGreaterThan(actionsBox.width - 64);
			expect(Math.round(action.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
		}
		expect(actions.textContent).toContain("Start free");

		find(sheet, 'button[command="close"]').click();
		await frame();
		expect(sheet.open).toBe(false);
	});

	test("animates the sheet in, and drops the animation when motion is reduced", async () => {
		await page.viewport(375, 800);
		let host = mount(375);
		let sheet = find<HTMLDialogElement>(host, '[data-slot="site-header-sheet"]');

		sheet.showModal();
		expect(getComputedStyle(sheet).animationName).toBe("ui-site-header-sheet-enter");
		sheet.close();

		await cdp().send("Emulation.setEmulatedMedia", {
			features: [{ name: "prefers-reduced-motion", value: "reduce" }],
		});
		sheet.showModal();
		expect(getComputedStyle(sheet).animationName).toBe("none");
	});
});

/** The horizontal center of an icon on screen. */
function centre(icon: Element): number {
	let box = icon.getBoundingClientRect();
	return box.left + box.width / 2;
}

/** Whether a press `x`, `y` pixels away from a button's center lands on it. */
function pressable(button: Element, x: number, y: number): boolean {
	let box = button.getBoundingClientRect();
	let hit = document.elementFromPoint(box.left + box.width / 2 + x, box.top + box.height / 2 + y);
	return hit !== null && button.contains(hit);
}

/** The corners of a 44px square around a button's center, half a pixel inside it. */
const TARGET_CORNERS: Array<[x: number, y: number]> = [
	[-21.5, -21.5],
	[21.5, -21.5],
	[-21.5, 21.5],
	[21.5, 21.5],
];

describe("SiteHeader menu buttons", () => {
	for (let dir of ["ltr", "rtl"] as const) {
		for (let variant of ["bar", "floating"] as const) {
			for (let width of [320, 390, 1000]) {
				test(`keep the ${variant} menu, close and chevron icons on one axis at ${width}px in ${dir}`, async () => {
					await page.viewport(width, 800);
					if (dir === "rtl") rightToLeft();
					document.body.style.margin = "0";
					onTestFinished(() => document.body.removeAttribute("style"));
					let host = mount(width, variant);
					let menu = find(host, '[data-slot="site-header-menu-button"]');
					let sheet = find(host, '[data-slot="site-header-sheet"]');
					let menuAxis = centre(find<SVGElement>(menu, "svg"));
					expect(TARGET_CORNERS.every(([x, y]) => pressable(menu, x, y))).toBe(true);

					menu.click();
					await frame();
					let close = find(sheet, 'button[command="close"]');
					let row = find(sheet, "summary");
					let list = find(sheet, "nav > ul").getBoundingClientRect();
					let axis = centre(find<SVGElement>(close, "svg"));

					expect(axis).toBeCloseTo(menuAxis, 1);
					expect(axis).toBeCloseTo(centre(find<SVGElement>(row, "svg")), 1);
					expect(TARGET_CORNERS.every(([x, y]) => pressable(close, x, y))).toBe(true);
					expect(row.getBoundingClientRect().width).toBeCloseTo(list.width, 1);
				});
			}
		}
	}

	test("draw no frame or fill at rest", async () => {
		await page.viewport(390, 800);
		let host = mount(390);
		host.style.setProperty("--ui-bg", "rgb(255, 255, 255)");
		host.style.setProperty("--ui-shadow-control", "inset 0 0 0 1px rgb(0, 0, 0)");

		for (let selector of [
			'[data-slot="site-header-menu-button"]',
			'[data-slot="site-header-sheet"] button[command="close"]',
		]) {
			let style = getComputedStyle(find(host, selector));
			expect(style.boxShadow).toBe("none");
			expect(style.borderTopWidth).toBe("0px");
			expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		}
	});
});

describe("SiteHeader on a desktop", () => {
	test("shows the links, hides the menu button, and centers the navigation", async () => {
		await page.viewport(1280, 800);
		let host = mount(1280);
		let nav = find(host, '[data-slot="site-header-nav"]');

		expect(getComputedStyle(nav).display).toBe("flex");
		expect(getComputedStyle(find(host, '[data-slot="site-header-menu-button"]')).display).toBe(
			"none",
		);
		let box = nav.getBoundingClientRect();
		expect(Math.abs(box.left + box.width / 2 - 640)).toBeLessThan(2);
		for (let link of nav.querySelectorAll<HTMLElement>("a")) {
			expect(getComputedStyle(link).textDecorationLine).toBe("none");
		}
	});

	test("widens the actions to fit their tools rather than overlapping them, when the brand is short", async () => {
		await page.viewport(1100, 800);
		let host = document.createElement("div");
		host.style.width = "1100px";
		document.body.appendChild(host);
		render(
			<SiteHeader>
				<SiteHeader.Brand>
					<a href="/">Home</a>
				</SiteHeader.Brand>
				<SiteHeader.Nav>
					{["Articles", "Tutorials", "Notes", "Links", "Glossary", "Archives", "About"].map(
						(label) => (
							<SiteHeader.Link href={`/${label.toLowerCase()}`}>{label}</SiteHeader.Link>
						),
					)}
				</SiteHeader.Nav>
				<SiteHeader.Actions>
					<SiteHeader.Tools>
						{["Search", "Random", "Feed", "Theme", "Code"].map((label) => (
							<a
								href={`/${label.toLowerCase()}`}
								aria-label={label}
								style={{ display: "block", flex: "none", width: "40px", height: "40px" }}
							/>
						))}
					</SiteHeader.Tools>
					<SiteHeader.Action href="/subscribe" variant="primary">
						Subscribe
					</SiteHeader.Action>
				</SiteHeader.Actions>
			</SiteHeader>,
			{ container: host },
		);
		await frame();

		let tools = Array.from(host.querySelectorAll<HTMLElement>('[data-slot="site-header-tools"] a'));
		let action = find(host, '[data-slot="site-header-bar"] a[href="/subscribe"]');
		let nav = find(host, '[data-slot="site-header-nav"]');
		expect(tools.at(-1)!.getBoundingClientRect().right).toBeLessThanOrEqual(
			action.getBoundingClientRect().left,
		);
		expect(nav.getBoundingClientRect().right).toBeLessThanOrEqual(
			tools[0]!.getBoundingClientRect().left,
		);
	});

	test("opens a mega panel flush under the bar, one track per column", async () => {
		await page.viewport(1280, 800);
		let host = mount(1280);
		let bar = find(host, '[data-slot="site-header-bar"]');
		let trigger = find(host, '[data-slot="site-header-group-trigger"]');
		let panel = find(host, '[data-slot="site-header-panel"]');

		trigger.click();
		await frame();

		expect(panel.matches(":popover-open")).toBe(true);
		expect(getComputedStyle(find(trigger, "svg")).rotate).toBe("180deg");
		let barBox = bar.getBoundingClientRect();
		let panelBox = panel.getBoundingClientRect();
		expect(Math.abs(panelBox.top - barBox.bottom)).toBeLessThan(1);
		expect(panelBox.width).toBe(barBox.width);
		let tracks = getComputedStyle(
			find(panel, '[data-slot="site-header-panel-grid"]'),
		).gridTemplateColumns.split(" ");
		expect(tracks).toHaveLength(3);

		trigger.click();
		await frame();
		expect(panel.matches(":popover-open")).toBe(false);
	});

	test("matches a floating panel to the floating bar's width", async () => {
		await page.viewport(1440, 800);
		let host = mount(1440, "floating");
		let bar = find(host, '[data-slot="site-header-bar"]');
		let panel = find(host, '[data-slot="site-header-panel"]');

		find(host, '[data-slot="site-header-group-trigger"]').click();
		await frame();

		let barBox = bar.getBoundingClientRect();
		let panelBox = panel.getBoundingClientRect();
		expect(barBox.width).toBeLessThan(1440);
		expect(Math.abs(panelBox.left - barBox.left)).toBeLessThan(1);
		expect(Math.abs(panelBox.width - barBox.width)).toBeLessThan(1);
		expect(panelBox.top).toBeGreaterThan(barBox.bottom);
	});
});

describe("SiteHeader prefetch", () => {
	test("leaves every link unprefetched by default", () => {
		let host = mount(1440);

		expect(host.querySelectorAll("a[data-rmx-prefetch]")).toHaveLength(0);
	});

	test("prefetches every link and action on intent, in the bar, the panels and the sheet", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<SiteHeader prefetch="intent">
				<SiteHeader.Brand>
					<a href="/">Keel</a>
				</SiteHeader.Brand>
				<SiteHeader.Nav>
					<ProductGroup />
					<SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link>
				</SiteHeader.Nav>
				<SiteHeader.Actions>
					<SiteHeader.Action href="/login">Log in</SiteHeader.Action>
					<SiteHeader.Action href="/signup" variant="primary">
						Start free
					</SiteHeader.Action>
				</SiteHeader.Actions>
			</SiteHeader>,
			{ container: host },
		);

		let links = [...host.querySelectorAll<HTMLAnchorElement>('a:not([href="/"])')];
		let hrefs = new Set(links.map((link) => link.getAttribute("href")));
		expect(hrefs).toEqual(
			new Set([
				"/uptime",
				"/cron",
				"/on-call",
				"/incidents",
				"/status",
				"/features",
				"/pricing",
				"/login",
				"/signup",
			]),
		);
		for (let link of links) expect(link.dataset.rmxPrefetch, link.href).toBe("intent");
	});
});

describe("SiteHeader ids", () => {
	test("derives the sheet, panel and anchor ids from its id, so every render matches", () => {
		let markup = () => {
			let host = document.createElement("div");
			document.body.appendChild(host);
			render(
				<SiteHeader id="site-header">
					<SiteHeader.Brand>
						<a href="/">Keel</a>
					</SiteHeader.Brand>
					<SiteHeader.Nav>
						<ProductGroup />
						<SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link>
					</SiteHeader.Nav>
				</SiteHeader>,
				{ container: host },
			);
			let html = host.innerHTML;
			host.remove();
			return html;
		};
		let first = markup();

		expect(first).toContain('id="site-header-sheet"');
		expect(first).toContain('id="site-header-panel-0"');
		expect(first).toContain("--site-header-bar");
		expect(markup()).toBe(first);
	});
});

describe("SiteHeader parts", () => {
	test("writes the links once and draws them in the bar and in the sheet", () => {
		let host = mount(1280);
		let bar = find(host, '[data-slot="site-header-nav"]');
		let sheet = find(host, '[data-slot="site-header-sheet-nav"]');

		expect(host.querySelectorAll('a[href="/pricing"]')).toHaveLength(2);
		expect(bar.querySelector('a[href="/pricing"]')).not.toBeNull();
		expect(sheet.querySelector('a[href="/pricing"]')).not.toBeNull();
		expect(bar.getAttribute("aria-label")).toBe("Main");
		expect(sheet.getAttribute("aria-label")).toBe("Main");
		expect(find(host, '[data-slot="site-header-sheet-top"]').textContent).toContain("Keel");
		expect(
			find(host, '[data-slot="site-header-sheet"]').querySelector("summary")?.textContent,
		).toBe("Product");
		expect(sheet.querySelector('[data-slot="site-header-column-link-description"]')).toBeNull();
	});

	test("draws tools on the bar alone and the sheet's own content in the sheet alone", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<SiteHeader>
				<SiteHeader.Actions>
					<SiteHeader.Tools>
						<button type="button" id="search">
							Search
						</button>
					</SiteHeader.Tools>
				</SiteHeader.Actions>
				<SiteHeader.Sheet>
					<p id="more">More</p>
				</SiteHeader.Sheet>
			</SiteHeader>,
			{ container: host },
		);

		expect(host.querySelectorAll("#search")).toHaveLength(1);
		expect(find(host, '[data-slot="site-header-bar"]').querySelector("#search")).not.toBeNull();
		expect(host.querySelectorAll("#more")).toHaveLength(1);
		expect(find(host, '[data-slot="site-header-sheet"]').querySelector("#more")).not.toBeNull();
	});

	test("leaves no sheet foot when the actions hold tools alone", async () => {
		await page.viewport(375, 800);
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<SiteHeader>
				<SiteHeader.Actions>
					<SiteHeader.Tools>
						<button type="button">Search</button>
					</SiteHeader.Tools>
				</SiteHeader.Actions>
			</SiteHeader>,
			{ container: host },
		);
		let sheet = find<HTMLDialogElement>(host, '[data-slot="site-header-sheet"]');
		sheet.showModal();

		let foot = find(sheet, '[data-slot="site-header-sheet-actions"]');
		expect(getComputedStyle(foot).display).toBe("none");
		sheet.close();
	});

	test("places the brand first and the actions last whatever order they are written in", async () => {
		await page.viewport(1280, 800);
		let host = document.createElement("div");
		host.style.width = "1280px";
		document.body.appendChild(host);
		render(
			<SiteHeader>
				<SiteHeader.Actions>
					<SiteHeader.Action href="/signup" variant="primary">
						Start free
					</SiteHeader.Action>
				</SiteHeader.Actions>
				<SiteHeader.Brand>
					<a href="/">Keel</a>
				</SiteHeader.Brand>
			</SiteHeader>,
			{ container: host },
		);
		let row = find(host, '[data-slot="site-header-row"]').getBoundingClientRect();
		let brand = find(host, '[data-slot="site-header-brand"]').getBoundingClientRect();
		let action = find(host, '[data-slot="site-header-action"]').getBoundingClientRect();

		expect(brand.left).toBeLessThan(action.left);
		expect(Math.abs(brand.top + brand.height / 2 - (action.top + action.height / 2))).toBeLessThan(
			2,
		);
		expect(row.right - action.right).toBeLessThan(64);
	});

	test("draws parts alone with the header's defaults", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<ul>
				<SiteHeader.Link href="/pricing" aria-current="page">
					Pricing
				</SiteHeader.Link>
				<SiteHeader.ColumnLink href="/uptime">
					<SiteHeader.ColumnLinkIcon>
						<svg viewBox="0 0 24 24" />
					</SiteHeader.ColumnLinkIcon>
					Uptime
					<SiteHeader.ColumnLinkDescription>Probes</SiteHeader.ColumnLinkDescription>
				</SiteHeader.ColumnLink>
			</ul>,
			{ container: host },
		);

		let link = find<HTMLAnchorElement>(host, '[data-slot="site-header-link"]');
		expect(link.getAttribute("aria-current")).toBe("page");
		expect(link.hasAttribute("data-rmx-prefetch")).toBe(false);
		let icon = find(host, '[data-slot="site-header-column-link-icon"]');
		let description = find(host, '[data-slot="site-header-column-link-description"]');
		expect(icon.getAttribute("aria-hidden")).toBe("true");
		expect(icon.getBoundingClientRect().left).toBeLessThan(
			description.getBoundingClientRect().left,
		);
	});
});

describe("SiteHeader right to left", () => {
	test("points the panel footer's arrow left, in the sheet and in the desktop panel", () => {
		rightToLeft();
		for (let width of [390, 1280]) {
			let host = mount(width);
			let arrows = host.querySelectorAll(
				'[data-slot="site-header-panel-footer"] span[aria-hidden="true"]',
			);

			expect(arrows.length).toBeGreaterThan(1);
			for (let arrow of arrows) expect(facing(arrow, "right")).toBe("left");
		}
	});
});
