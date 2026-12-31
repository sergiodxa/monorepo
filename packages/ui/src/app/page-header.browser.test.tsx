/**
 * Tests for {@link PageHeader} in a real browser: secondary, primary, then overflow actions on
 * the title's row, the description kept under the title at any width, the trail or parent link
 * by width, tabs marking the current view, tabs folding into "More" at 375px with the current tab
 * kept in the row, the sticky variant compacting, and wrapping at 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";

import { facing, rightToLeft } from "../test/direction.js";

import { PageHeader } from "./page-header.js";

let mounted: RenderResult | undefined;

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.innerHTML = "";
	await cdp().send("Emulation.setEmulatedMedia", { features: [] });
	await page.viewport(1280, 800);
});

/** One step of a test's trail. */
interface Crumb {
	label: string;
	href?: string;
}

/** One tab of a test's header. */
interface Tab {
	href: string;
	label: string;
	count?: number;
	current?: boolean;
}

/** The trail to one monitor. */
const CRUMBS: Crumb[] = [{ label: "Monitors", href: "#monitors" }, { label: "api.acme.dev" }];

/** Every style rule on the page that sets `container-type`, with its at-rule ancestors. */
function containerTypeRules(): Array<{ rule: CSSStyleRule; ancestors: string[] }> {
	let found: Array<{ rule: CSSStyleRule; ancestors: string[] }> = [];
	let visit = (rules: CSSRuleList, ancestors: string[]) => {
		for (let rule of rules) {
			if (rule instanceof CSSSupportsRule)
				visit(rule.cssRules, [...ancestors, `@supports ${rule.conditionText}`]);
			else if (rule instanceof CSSMediaRule)
				visit(rule.cssRules, [...ancestors, `@media ${rule.conditionText}`]);
			else if (rule instanceof CSSLayerBlockRule) visit(rule.cssRules, ancestors);
			else if (rule instanceof CSSStyleRule) {
				if (rule.style.containerType !== "") found.push({ rule, ancestors });
				if (rule.cssRules.length > 0) visit(rule.cssRules, ancestors);
			}
		}
	};
	for (let sheet of document.styleSheets) visit(sheet.cssRules, []);
	for (let sheet of document.adoptedStyleSheets) visit(sheet.cssRules, []);
	return found;
}

/** Three views of one monitor. */
const TABS: Tab[] = [
	{ href: "#overview", label: "Overview", current: true },
	{ href: "#incidents", label: "Incidents", count: 3 },
	{ href: "#settings", label: "Settings" },
];

/** A repository's views with their counts, the way a code host's header lists them. */
const REPO_TABS: Tab[] = [
	{ href: "#code", label: "Code", current: true },
	{ href: "#issues", label: "Issues", count: 26 },
	{ href: "#pulls", label: "Pull requests", count: 71 },
	{ href: "#actions", label: "Actions" },
	{ href: "#insights", label: "Insights" },
];

/** The labels of the tab links shown in the row, in order. */
function rowTabs(): string[] {
	return [...document.querySelectorAll<HTMLAnchorElement>('[data-slot="page-header-tabs"] a')]
		.filter((link) => link.checkVisibility())
		.map((link) => link.firstChild!.textContent!);
}

/** What a test's header holds; each field draws one part, and an unset one leaves it out. */
interface HeaderOptions {
	sticky?: boolean;
	crumbs?: Crumb[];
	parent?: { href: string; label: string };
	title?: RemixNode;
	description?: RemixNode;
	status?: RemixNode;
	actions?: RemixNode;
	tabs?: Tab[];
	tabsLabel?: string;
}

/** Draws a header from a test's options, the parent link following the trail. */
function Header(handle: Handle<HeaderOptions>) {
	return () => {
		let {
			sticky,
			crumbs = [],
			parent,
			title,
			description,
			status,
			actions,
			tabs = [],
			tabsLabel,
		} = handle.props;
		let back =
			parent ??
			crumbs
				.slice(0, -1)
				.reverse()
				.find((crumb) => crumb.href);
		return (
			<PageHeader sticky={sticky}>
				{crumbs.length > 0 ? (
					<PageHeader.Crumbs aria-label="Breadcrumb">
						{crumbs.map((crumb, index) => (
							<PageHeader.Crumb href={crumb.href} current={index === crumbs.length - 1}>
								{crumb.label}
							</PageHeader.Crumb>
						))}
					</PageHeader.Crumbs>
				) : null}
				{back?.href ? <PageHeader.Parent href={back.href}>{back.label}</PageHeader.Parent> : null}
				{title !== undefined ? <PageHeader.Title>{title}</PageHeader.Title> : null}
				{status ? <PageHeader.Status>{status}</PageHeader.Status> : null}
				{actions ? <PageHeader.Actions>{actions}</PageHeader.Actions> : null}
				{description ? <PageHeader.Description>{description}</PageHeader.Description> : null}
				{tabs.length > 0 ? (
					<PageHeader.Tabs aria-label={tabsLabel}>
						{tabs.map((tab) => (
							<PageHeader.Tab href={tab.href} count={tab.count} current={tab.current}>
								{tab.label}
							</PageHeader.Tab>
						))}
					</PageHeader.Tabs>
				) : null}
			</PageHeader>
		);
	};
}

/** The monitor header's actions: secondary, primary, then the overflow last. */
const ACTIONS = (
	<>
		<button type="button">Pause</button>
		<button type="button">Edit monitor</button>
		<button type="button">More</button>
	</>
);

/** Mounts a monitor's header inside a box `width` wide. */
function mountHeader(width: string, options: HeaderOptions = {}) {
	mounted = render(
		<div style={`inline-size: ${width}`}>
			<Header
				crumbs={CRUMBS}
				title="api.acme.dev"
				description="HTTPS check every 30 seconds from 6 regions."
				status={<span>Up</span>}
				actions={ACTIONS}
				tabs={TABS}
				tabsLabel="Monitor views"
				{...options}
			/>
		</div>,
	);
}

/** Whether the element matching `selector` renders a box. */
function shown(selector: string): boolean {
	return document.querySelector(selector)?.checkVisibility({ visibilityProperty: true }) ?? false;
}

/** Holds the test until the browser has painted twice, after a scroll or style change. */
async function frames() {
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

describe("PageHeader", () => {
	test("fills a flex row it sits in, though it measures its own width", () => {
		mounted = render(
			<div style="display: flex; inline-size: 40rem">
				<PageHeader>
					<PageHeader.Title>api.acme.dev</PageHeader.Title>
				</PageHeader>
			</div>,
		);
		let header = document.querySelector<HTMLElement>('[data-slot="page-header"]')!;

		expect(header.getBoundingClientRect().width).toBeCloseTo(640, 0);
	});

	test("draws the secondary actions, then the primary action, then the overflow last", () => {
		mountHeader("60rem");
		let buttons = [...document.querySelectorAll('[data-slot="page-header-actions"] button')];
		expect(buttons.map((button) => button.textContent)).toEqual(["Pause", "Edit monitor", "More"]);
		let [pause, edit, more] = buttons.map((button) => button.getBoundingClientRect());
		expect(pause!.right).toBeLessThanOrEqual(edit!.left);
		expect(edit!.right).toBeLessThanOrEqual(more!.left);
		let header = document.querySelector('[data-slot="page-header"]')!.getBoundingClientRect();
		expect(Math.round(header.right - more!.right)).toBe(0);
	});

	test("keeps the actions at the end of the title's row, the description under both", async () => {
		await page.viewport(1280, 800);
		mountHeader("100%", { tabs: [] });
		let header = document.querySelector('[data-slot="page-header"]')!.getBoundingClientRect();
		let title = document.querySelector("h1")!.getBoundingClientRect();
		let actions = document
			.querySelector('[data-slot="page-header-actions"]')!
			.getBoundingClientRect();
		let description = document
			.querySelector('[data-slot="page-header-description"]')!
			.getBoundingClientRect();
		expect(
			Math.abs(actions.top + actions.height / 2 - (title.top + title.height / 2)),
		).toBeLessThan(4);
		expect(Math.round(header.right - actions.right)).toBe(0);
		expect(description.top).toBeGreaterThanOrEqual(Math.max(title.bottom, actions.bottom) - 1);
	});

	test("starts the content at the same place with and without actions on a wide pane", () => {
		let heights = [undefined, <button style="block-size: 40px">Add</button>].map((actions) => {
			mountHeader("60rem", { status: undefined, tabs: [], actions });
			let { height } = document.querySelector('[data-slot="page-header"]')!.getBoundingClientRect();
			document.body.replaceChildren();
			return height;
		});

		expect(heights[1]).toBe(heights[0]);
	});

	for (let width of ["60rem", "30rem"]) {
		test(`leaves 12px between a title row with a status pill and the description at ${width}`, () => {
			mountHeader(width, {
				status: <span style="display: inline-block; padding: 0.5rem 1rem">Open</span>,
				tabs: [],
			});
			let title = document.querySelector("h1")!.getBoundingClientRect();
			let status = document
				.querySelector('[data-slot="page-header-status"]')!
				.getBoundingClientRect();
			let description = document
				.querySelector('[data-slot="page-header-description"]')!
				.getBoundingClientRect();
			expect(
				Math.round(description.top - Math.max(title.bottom, status.bottom)),
			).toBeGreaterThanOrEqual(12);
		});
	}

	for (let width of [320, 360, 480]) {
		test(`never sets the primary action between the title and the description at ${width}px`, () => {
			mountHeader(`${width}px`, {
				title: "Articles",
				description: "Everything published on the blog, newest first.",
				status: undefined,
				actions: (
					<button type="button" style="padding: 0.5rem 1rem">
						New article
					</button>
				),
				tabs: [],
			});
			let title = document.querySelector("h1")!.getBoundingClientRect();
			let description = document
				.querySelector('[data-slot="page-header-description"]')!
				.getBoundingClientRect();
			let action = document
				.querySelector('[data-slot="page-header-actions"] button')!
				.getBoundingClientRect();
			let besideTitle = action.top < title.bottom && action.bottom > title.top;
			let afterDescription = action.top >= description.bottom;
			expect(besideTitle || afterDescription).toBe(true);
			expect(description.top).toBeLessThan(title.bottom + 16);
		});
	}

	test("starts actions that follow the description on the title's edge", () => {
		mountHeader("360px", {
			title: "Articles",
			description: "Everything published on the blog, newest first.",
			status: undefined,
			actions: <button type="button">New article</button>,
			tabs: [],
		});
		let title = document.querySelector("h1")!.getBoundingClientRect();
		let description = document
			.querySelector('[data-slot="page-header-description"]')!
			.getBoundingClientRect();
		let action = document
			.querySelector('[data-slot="page-header-actions"] button')!
			.getBoundingClientRect();
		expect(action.top).toBeGreaterThanOrEqual(description.bottom);
		expect(Math.abs(action.left - title.left)).toBeLessThan(1);
	});

	test("shows the trail on a wide pane and the parent link only on a narrow one", () => {
		mountHeader("60rem");
		expect(shown('[data-slot="page-header-crumbs"]')).toBe(true);
		expect(shown('[data-slot="page-header-parent"]')).toBe(false);
		mounted?.cleanup();

		mountHeader("30rem");
		expect(shown('[data-slot="page-header-crumbs"]')).toBe(false);
		let parent = document.querySelector<HTMLAnchorElement>('[data-slot="page-header-parent"]')!;
		expect(parent.checkVisibility()).toBe(true);
		expect(parent.getAttribute("href")).toBe("#monitors");
		expect(parent.textContent).toBe("Monitors");
	});

	test("sets the parent link's chevron on its label's row, centered with it", () => {
		mountHeader("20rem", { sticky: true });
		let parent = document.querySelector<HTMLAnchorElement>('[data-slot="page-header-parent"]')!;
		let chevron = parent.querySelector("svg")!.getBoundingClientRect();
		let label = document.createRange();
		label.selectNodeContents(parent.lastChild!);
		let text = label.getBoundingClientRect();

		expect(chevron.right).toBeLessThanOrEqual(text.left);
		expect(
			Math.abs((chevron.top + chevron.bottom) / 2 - (text.top + text.bottom) / 2),
		).toBeLessThan(2);
	});

	test("takes an explicit parent link", () => {
		mountHeader("20rem", { crumbs: [], parent: { href: "#all", label: "All monitors" } });
		let parent = document.querySelector<HTMLAnchorElement>('[data-slot="page-header-parent"]')!;
		expect(parent.getAttribute("href")).toBe("#all");
		expect(parent.checkVisibility()).toBe(true);
	});

	test("marks the current tab and counts the others", async () => {
		mountHeader("60rem");
		await expect
			.element(page.getByRole("navigation", { name: "Monitor views" }))
			.toBeInTheDocument();
		let links = [
			...document.querySelectorAll<HTMLAnchorElement>('[data-slot="page-header-tabs"] a'),
		];
		expect(links.map((link) => link.getAttribute("aria-current"))).toEqual(["page", null, null]);
		expect(links[1]!.querySelector('[data-slot="page-header-tab-count"]')!.textContent).toBe("3");
		expect(getComputedStyle(links[0]!, "::after").blockSize).toBe("2px");
		expect(document.querySelector("h1")!.textContent).toBe("api.acme.dev");
	});

	test("wraps at 320px without scrolling sideways", async () => {
		await page.viewport(320, 640);
		mountHeader("100%", {
			title: "checkout-service-production-eu-west-1.internal.acme.dev",
			tabs: [...TABS, { href: "#alerts", label: "Alert rules", count: 12 }],
		});
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
		let header = document.querySelector('[data-slot="page-header"]')!.getBoundingClientRect();
		let title = document.querySelector("h1")!.getBoundingClientRect();
		let actions = document
			.querySelector('[data-slot="page-header-actions"]')!
			.getBoundingClientRect();
		expect(title.right).toBeLessThanOrEqual(header.right);
		expect(actions.top).toBeGreaterThanOrEqual(title.bottom);
		let tabs = document.querySelector<HTMLElement>('[data-slot="page-header-tabs"]')!;
		expect(tabs.getBoundingClientRect().right).toBeLessThanOrEqual(320);
	});

	test("the sticky variant sticks under the top bar and compacts once stuck", async () => {
		await page.viewport(800, 600);
		mounted = render(
			<div
				id="scroller"
				style="block-size: 600px; overflow-y: auto; --ui-app-sticky-top: 56px; --ui-app-gutter: 24px; padding: 0 24px"
			>
				<div style="block-size: 56px">Top bar</div>
				<Header
					sticky
					crumbs={CRUMBS}
					title="api.acme.dev"
					description="HTTPS check every 30 seconds."
					actions={<button type="button">Edit monitor</button>}
				/>
				<div style="block-size: 2000px">Body</div>
			</div>,
		);
		let scroller = document.getElementById("scroller")!;
		let header = document.querySelector<HTMLElement>('[data-slot="page-header"]')!;
		let title = document.querySelector("h1")!;
		let fullHeight = header.getBoundingClientRect().height;
		expect(getComputedStyle(title).fontSize).toBe("24px");
		expect(Math.round(header.getBoundingClientRect().width)).toBe(800);

		scroller.scrollTop = 400;
		await frames();
		expect(Math.round(header.getBoundingClientRect().top)).toBe(56);
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(getComputedStyle(title).fontSize).toBe("16px");
		expect(header.getBoundingClientRect().height).toBeLessThan(fullHeight);
		expect(shown('[data-slot="page-header-description"]')).toBe(false);

		scroller.scrollTop = 0;
		await frames();
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(getComputedStyle(title).fontSize).toBe("24px");
	});

	test("the sticky variant covers the gutter on both sides under a border-box reset", async () => {
		await page.viewport(375, 600);
		mounted = render(
			<div
				id="scroller"
				style="box-sizing: border-box; block-size: 600px; overflow-y: auto; --ui-app-gutter: 16px; padding: 0 16px"
			>
				<style>{"#scroller * { box-sizing: border-box; }"}</style>
				<Header sticky title="api.acme.dev" description="HTTPS check every 30 seconds." />
				<div style="block-size: 2000px">Body</div>
			</div>,
		);
		let scroller = document.getElementById("scroller")!.getBoundingClientRect();
		let header = document.querySelector<HTMLElement>('[data-slot="page-header"]')!;
		let box = header.getBoundingClientRect();

		expect(Math.round(box.left)).toBe(Math.round(scroller.left));
		expect(Math.round(box.right)).toBe(Math.round(scroller.right));
	});

	test("the sticky header stays a width container where scroll-state containers are unknown", () => {
		mounted = render(<Header sticky crumbs={CRUMBS} title="api.acme.dev" />);
		let rules = containerTypeRules();
		let plain = rules.filter(({ rule }) => rule.style.containerType === "inline-size");
		let stuck = rules.filter(({ rule }) => rule.style.containerType.includes("scroll-state"));

		expect(plain.some(({ ancestors }) => ancestors.length === 0)).toBe(true);
		expect(stuck.length).toBeGreaterThan(0);
		for (let { rule, ancestors } of stuck) {
			expect(ancestors, rule.cssText).toContain("@supports (container-type: scroll-state)");
		}
	});

	test("under reduced motion the sticky header sticks at full size", async () => {
		await cdp().send("Emulation.setEmulatedMedia", {
			features: [{ name: "prefers-reduced-motion", value: "reduce" }],
		});
		mounted = render(
			<div id="scroller" style="block-size: 600px; overflow-y: auto">
				<Header sticky title="api.acme.dev" description="HTTPS check every 30 seconds." />
				<div style="block-size: 2000px">Body</div>
			</div>,
		);
		document.getElementById("scroller")!.scrollTop = 400;
		await frames();
		let header = document.querySelector<HTMLElement>('[data-slot="page-header"]')!;
		expect(Math.round(header.getBoundingClientRect().top)).toBe(0);
		expect(getComputedStyle(document.querySelector("h1")!).fontSize).toBe("24px");
		expect(shown('[data-slot="page-header-description"]')).toBe(true);
	});

	test("folds a repository's tabs into More at 375px without scrolling sideways", async () => {
		await page.viewport(375, 700);
		mountHeader("100%", { title: "acme / delta", tabs: REPO_TABS, tabsLabel: "Repository" });
		let nav = document.querySelector<HTMLElement>('[data-slot="page-header-tabs"]')!;
		let more = page.getByRole("navigation", { name: "Repository" }).getByRole("button", {
			name: "More",
		});

		expect(rowTabs()).toEqual(["Code", "Issues"]);
		await expect.element(more).toBeVisible();
		expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);

		await more.click();
		let menu = page.getByRole("menu", { name: "More" });
		await expect.element(menu).toBeVisible();
		let items = [...menu.element().querySelectorAll("a")];
		expect(items.map((item) => item.getAttribute("href"))).toEqual([
			"#pulls",
			"#actions",
			"#insights",
		]);
		expect(items[0]!.textContent).toBe("Pull requests71");
		let box = menu.element().getBoundingClientRect();
		expect(box.right).toBeLessThanOrEqual(375);
		expect(box.top).toBeGreaterThanOrEqual(more.element().getBoundingClientRect().bottom);
	});

	test("sets More in the same type as the tabs beside it", async () => {
		await page.viewport(375, 700);
		mountHeader("100%", { title: "acme / delta", tabs: REPO_TABS, tabsLabel: "Repository" });
		let nav = document.querySelector<HTMLElement>('[data-slot="page-header-tabs"]')!;
		let tab = nav.querySelector("a")!;
		let more = nav.querySelector("button")!;

		expect(getComputedStyle(more).fontSize).toBe(getComputedStyle(tab).fontSize);
		expect(getComputedStyle(more).lineHeight).toBe(getComputedStyle(tab).lineHeight);
	});

	test("keeps the current tab in the narrow row when it would have folded", async () => {
		await page.viewport(375, 700);
		mountHeader("100%", {
			tabs: REPO_TABS.map((tab) => ({ ...tab, current: tab.label === "Actions" })),
		});

		expect(rowTabs()).toEqual(["Code", "Actions"]);
		let current = document.querySelector<HTMLElement>(
			'[data-slot="page-header-tabs"] [aria-current="page"]',
		)!;
		expect(current.checkVisibility()).toBe(true);
		let menu = document.querySelector<HTMLElement>('[role="menu"]')!;
		expect([...menu.querySelectorAll("a")].map((item) => item.getAttribute("href"))).toEqual([
			"#issues",
			"#pulls",
			"#insights",
		]);
	});

	test("shows every tab in the row on a wide header, with no More", async () => {
		mountHeader("60rem", { tabs: REPO_TABS });

		expect(rowTabs()).toEqual(["Code", "Issues", "Pull requests", "Actions", "Insights"]);
		expect(shown('[data-slot="page-header-tabs-more"]')).toBe(false);
	});

	test("a part rendered alone draws with the header's defaults", () => {
		mounted = render(
			<>
				<PageHeader.Title>Alone</PageHeader.Title>
				<PageHeader.Description>Still a line.</PageHeader.Description>
			</>,
		);
		expect(document.querySelector("h1")!.textContent).toBe("Alone");
		expect(document.querySelector('[data-slot="page-header-description"]')!.textContent).toBe(
			"Still a line.",
		);
	});

	test("a title alone leaves no empty rows: the header is the title plus its bottom padding and rule", () => {
		mounted = render(
			<div style="inline-size: 60rem">
				<PageHeader>
					<PageHeader.Title>api.acme.dev</PageHeader.Title>
				</PageHeader>
			</div>,
		);
		let header = document.querySelector('[data-slot="page-header"]')!.getBoundingClientRect();
		let title = document.querySelector("h1")!.getBoundingClientRect();
		expect(Math.round(header.height - title.height)).toBe(17);
		expect(document.querySelector('[data-slot="page-header-actions"]')).toBeNull();
	});

	test("leaves three tabs in the row at 375px, where More would stand in for one", async () => {
		await page.viewport(375, 700);
		mountHeader("100%");

		expect(rowTabs()).toEqual(["Overview", "Incidents", "Settings"]);
		expect(document.querySelector('[data-slot="page-header-tabs-more"]')).toBeNull();
		let nav = document.querySelector<HTMLElement>('[data-slot="page-header-tabs"]')!;
		expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
	});
});

describe("PageHeader right to left", () => {
	test("points the parent link's chevron right", () => {
		rightToLeft();
		mountHeader("390px");
		let chevron = document.querySelector('[data-slot="page-header-parent"] svg')!;

		expect(facing(chevron, "left")).toBe("right");
	});
});

describe("PageHeader status on a narrow pane", () => {
	/** A badge that says a whole sentence on one line. */
	const SENTENCE = (
		<span style="white-space: nowrap; display: inline-block">Failing since Tuesday morning</span>
	);

	/** The title's box and the status's. */
	function row() {
		let box = (slot: string) =>
			document.querySelector(`[data-slot="page-header-${slot}"]`)!.getBoundingClientRect();
		return { header: box("title").left, title: box("title"), status: box("status") };
	}

	for (let [width, actions] of [
		["20rem", undefined],
		["20rem", ACTIONS],
		["38rem", ACTIONS],
	] as const) {
		test(`puts a long status under a long title at ${width} ${actions ? "with" : "without"} actions`, () => {
			let options = { title: "The Atlas of Small Coastal Stations", tabs: [], actions };
			mountHeader(width, { ...options, status: undefined });
			let alone = document.querySelector("h1")!.getBoundingClientRect().width;
			mounted?.cleanup();
			mountHeader(width, { ...options, status: SENTENCE });
			let { title, status } = row();

			expect(title.width).toBeCloseTo(alone, 0);
			expect(status.top).toBeGreaterThanOrEqual(title.bottom);
			expect(status.left).toBeCloseTo(title.left, 0);
		});
	}

	test("keeps a short status beside a title it fits next to", () => {
		mountHeader("20rem");
		let { title, status } = row();

		expect(status.left - title.right).toBeCloseTo(8, 0);
		expect(status.top).toBeLessThan(title.bottom);
	});
});
