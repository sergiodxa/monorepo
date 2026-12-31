/**
 * Lays the settings frame out in a real browser: the nav marks the current section, sits
 * beside the content when wide, and on a narrow container becomes the index page while a
 * section page shows its content with a back link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { facing, rightToLeft } from "../test/direction.js";

import { SettingsLayout } from "./settings-layout.js";

/** One section of a test's nav. */
interface Item {
	href: string;
	label: string;
	current?: boolean;
}

/** A run of sections under a heading. */
interface Group {
	label?: string;
	items: Item[];
}

const NAV: ReadonlyArray<Group> = [
	{
		label: "Workspace",
		items: [
			{ href: "/settings/general", label: "General" },
			{ href: "/settings/monitors", label: "Monitor defaults", current: true },
			{ href: "/settings/billing", label: "Billing" },
		],
	},
	{ label: "Account", items: [{ href: "/settings/profile", label: "Profile" }] },
];

/** Draws a test's nav groups as the layout's parts. */
function Nav(handle: Handle<{ sections: ReadonlyArray<Group> }>) {
	return () => (
		<SettingsLayout.Nav aria-label="Settings">
			{handle.props.sections.map((group) => (
				<SettingsLayout.Group>
					{group.label ? (
						<SettingsLayout.GroupLabel>{group.label}</SettingsLayout.GroupLabel>
					) : null}
					{group.items.map((item) => (
						<SettingsLayout.Item href={item.href} current={item.current}>
							{item.label}
						</SettingsLayout.Item>
					))}
				</SettingsLayout.Group>
			))}
		</SettingsLayout.Nav>
	);
}

/**
 * Mounts the layout on `page` in a host `width` pixels wide and returns the host; `sections`
 * set to `null` mounts it without a nav, the way a swapped app-shell panel uses it.
 */
function mount(
	width: number,
	page: SettingsLayout.Page = "section",
	sections: ReadonlyArray<Group> | null = NAV,
): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<SettingsLayout page={page}>
			{sections ? <Nav sections={sections} /> : null}
			<SettingsLayout.Content>
				<SettingsLayout.Back href="/settings">Settings</SettingsLayout.Back>
				<h1>Monitor defaults</h1>
			</SettingsLayout.Content>
		</SettingsLayout>,
		{ container: host },
	);
	return host;
}

/** Whether `element` takes up space on the page. */
function shown(element: Element | null): boolean {
	return element !== null && element.getBoundingClientRect().height > 0;
}

/** The nav, the content column and the back link in `host`. */
function parts(host: HTMLElement) {
	return {
		nav: host.querySelector("nav"),
		content: host.querySelector('[data-slot="settings-content"]'),
		back: host.querySelector('[data-slot="settings-back"]'),
	};
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("SettingsLayout", () => {
	test("marks only the current section with aria-current", () => {
		let host = mount(1024);
		let current = host.querySelectorAll('[aria-current="page"]');

		expect(current).toHaveLength(1);
		expect(current[0]?.textContent).toBe("Monitor defaults");
		expect(current[0]?.getAttribute("href")).toBe("/settings/monitors");
		expect(host.querySelector("nav")?.getAttribute("aria-label")).toBe("Settings");
	});

	test("puts the nav beside the content and hides the back link when wide", () => {
		let { nav, content, back } = parts(mount(1024));

		expect(shown(nav)).toBe(true);
		expect(shown(back)).toBe(false);
		expect(content!.getBoundingClientRect().left).toBeGreaterThan(
			nav!.getBoundingClientRect().right,
		);
		expect(content!.getBoundingClientRect().width).toBeLessThanOrEqual(42 * 16 + 1);
	});

	test("shows a section page's content and back link alone when narrow", () => {
		let { nav, content, back } = parts(mount(375));

		expect(shown(nav)).toBe(false);
		expect(shown(content)).toBe(true);
		expect(shown(back)).toBe(true);
		expect(back?.getAttribute("href")).toBe("/settings");
		expect(back?.textContent).toBe("Settings");
	});

	test("shows the index page as the nav alone when narrow, with touch-sized rows", () => {
		let host = mount(375, "index");
		let { nav, content, back } = parts(host);

		expect(shown(nav)).toBe(true);
		expect(shown(content)).toBe(false);
		expect(back).toBeNull();
		let row = host.querySelector('[data-slot="settings-nav-item"]')!;
		expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
	});

	test("keeps 32px nav rows when wide", () => {
		let host = mount(1024);
		let row = host.querySelector('[data-slot="settings-nav-item"]')!;

		expect(row.getBoundingClientRect().height).toBe(32);
	});

	test("never scrolls sideways at 320px", () => {
		let host = mount(320);

		expect(host.scrollWidth).toBeLessThanOrEqual(320);
	});

	test("without sections, draws one content column and no nav when wide", () => {
		let host = mount(1024, "section", null);
		let { content, back } = parts(host);
		let grid = host.querySelector('[data-slot="settings-layout"] > div')!;

		expect(host.querySelectorAll("nav")).toHaveLength(0);
		expect(getComputedStyle(grid).gridTemplateColumns.split(" ")).toHaveLength(1);
		expect(content!.getBoundingClientRect().left).toBe(host.getBoundingClientRect().left);
		expect(content!.getBoundingClientRect().width).toBeLessThanOrEqual(42 * 16 + 1);
		expect(shown(back)).toBe(false);
	});

	test("without sections, shows a narrow section page's content and back link", () => {
		let { nav, content, back } = parts(mount(375, "section", null));

		expect(nav).toBeNull();
		expect(shown(content)).toBe(true);
		expect(shown(back)).toBe(true);
	});

	test("without sections, shows the index page's content when narrow", () => {
		let { content } = parts(mount(375, "index", null));

		expect(shown(content)).toBe(true);
	});

	test("names each group's list by its label, and leaves an unlabelled list unnamed", () => {
		let host = mount(1024, "section", [...NAV, { items: [{ href: "/x", label: "X" }] }]);
		let lists = [...host.querySelectorAll("ul")];
		expect(document.getElementById(lists[0]!.getAttribute("aria-labelledby")!)?.textContent).toBe(
			"Workspace",
		);
		expect(lists[2]!.hasAttribute("aria-labelledby")).toBe(false);
	});

	test("aims the section links and the back link at the frame it is given", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<SettingsLayout frame="main">
				<Nav sections={NAV} />
				<SettingsLayout.Content>
					<SettingsLayout.Back href="/settings">Settings</SettingsLayout.Back>
					<h1>Monitor defaults</h1>
				</SettingsLayout.Content>
			</SettingsLayout>,
			{ container: host },
		);

		let links = host.querySelectorAll<HTMLAnchorElement>(
			'[data-slot="settings-nav-item"], [data-slot="settings-back"]',
		);
		expect(links.length).toBeGreaterThan(1);
		for (let link of links) expect(link.dataset.rmxTarget).toBe("main");
		expect(mount(640).querySelector("[data-rmx-target]")).toBeNull();
	});
});

describe("SettingsLayout right to left", () => {
	test("points the back link's chevron right", () => {
		rightToLeft();
		let chevron = mount(390).querySelector('[data-slot="settings-back"] svg')!;

		expect(facing(chevron, "left")).toBe("right");
	});
});
