/**
 * Renders `Sidebar.MenuLink` rows and their `Sidebar.MenuBadge` in a real browser: the default
 * row and badge keep their look, and each `--ui-sidebar-link-*` and `--ui-sidebar-badge-*`
 * property set on an ancestor restyles the rows, the current row and its badge. A whole shell
 * checks the rail's height and its separator's place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { raw } from "@sdxc/u/general";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { rightToLeft } from "../test/direction.js";
import { offCentre } from "../test/generated-box.js";

import { Sidebar } from "./sidebar.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a menu of an Inbox row, current, and an Archive row, each with a badge. */
function mount(mix?: Sidebar.MenuProps["mix"], size?: Sidebar.MenuButtonSize): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "240px";
	document.body.appendChild(host);
	let rows: RemixNode = (
		<Sidebar.Menu mix={mix}>
			<Sidebar.MenuItem>
				<Sidebar.MenuLink href="/inbox" active size={size}>
					<span>Inbox</span>
					<Sidebar.MenuBadge>24</Sidebar.MenuBadge>
				</Sidebar.MenuLink>
			</Sidebar.MenuItem>
			<Sidebar.MenuItem>
				<Sidebar.MenuLink href="/archive" size={size}>
					<span>Archive</span>
					<Sidebar.MenuBadge>3</Sidebar.MenuBadge>
				</Sidebar.MenuLink>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	);
	mounted = render(rows, { container: host });
	return host;
}

/** The row linking to `href`. */
function row(host: HTMLElement, href: string): HTMLAnchorElement {
	return host.querySelector(`a[href="${href}"]`)!;
}

/** The badge inside the row linking to `href`. */
function badge(host: HTMLElement, href: string): HTMLElement {
	return row(host, href).querySelector('[data-slot="menu-badge"]')!;
}

/** Hovers `element` and settles its colour transition. */
async function hoverSettled(element: Element): Promise<void> {
	await userEvent.hover(element);
	for (let animation of document.getAnimations()) animation.finish();
}

describe("Sidebar.MenuLink custom properties", () => {
	test("keeps the default row: 36px minimum height, 14px text, 8px corners, current tinted", () => {
		let host = mount([raw({ "--ui-neutral-bg-tint-hover": "rgb(30, 31, 32)" })]);
		let inbox = getComputedStyle(row(host, "/inbox"));
		let archive = getComputedStyle(row(host, "/archive"));

		expect(archive.minHeight).toBe("36px");
		expect(archive.fontSize).toBe("14px");
		expect(archive.borderTopLeftRadius).toBe("8px");
		expect(archive.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		expect(inbox.backgroundColor).toBe("rgb(30, 31, 32)");
		expect(getComputedStyle(badge(host, "/inbox")).backgroundColor).toBe("rgb(30, 31, 32)");
		expect(getComputedStyle(badge(host, "/archive")).backgroundColor).toBe("rgb(30, 31, 32)");
	});

	test("restyles the current row, the row height, radius and font size from an ancestor", () => {
		let host = mount([
			raw({
				"--ui-sidebar-link-current-bg": "rgb(1, 2, 3)",
				"--ui-sidebar-link-current-fg": "rgb(4, 5, 6)",
				"--ui-sidebar-link-block-size": "52px",
				"--ui-sidebar-link-radius": "0px",
				"--ui-sidebar-link-font-size": "17px",
			} satisfies Sidebar.CustomProperties),
		]);
		let inbox = getComputedStyle(row(host, "/inbox"));
		let archive = getComputedStyle(row(host, "/archive"));

		expect(inbox.backgroundColor).toBe("rgb(1, 2, 3)");
		expect(inbox.color).toBe("rgb(4, 5, 6)");
		expect(archive.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		expect(archive.minHeight).toBe("52px");
		expect(row(host, "/archive").getBoundingClientRect().height).toBe(52);
		expect(archive.borderTopLeftRadius).toBe("0px");
		expect(archive.fontSize).toBe("17px");
	});

	test("overrides every size's own height and font size", () => {
		let host = mount(
			[
				raw({
					"--ui-sidebar-link-block-size": "48px",
					"--ui-sidebar-link-font-size": "15px",
				} satisfies Sidebar.CustomProperties),
			],
			"sm",
		);

		expect(getComputedStyle(row(host, "/archive")).minHeight).toBe("48px");
		expect(getComputedStyle(row(host, "/archive")).fontSize).toBe("15px");
	});

	test("tints a hovered row with the hover background", async () => {
		let host = mount([
			raw({ "--ui-sidebar-link-hover-bg": "rgb(7, 8, 9)" } satisfies Sidebar.CustomProperties),
		]);

		await hoverSettled(row(host, "/archive"));
		expect(getComputedStyle(row(host, "/archive")).backgroundColor).toBe("rgb(7, 8, 9)");
	});
});

describe("Sidebar.MenuBadge custom properties", () => {
	test("colours badges at rest and in the current row from an ancestor", () => {
		let host = mount([
			raw({
				"--ui-sidebar-badge-bg": "rgb(10, 11, 12)",
				"--ui-sidebar-badge-fg": "rgb(13, 14, 15)",
				"--ui-sidebar-badge-current-bg": "rgb(16, 17, 18)",
				"--ui-sidebar-badge-current-fg": "rgb(19, 20, 21)",
			} satisfies Sidebar.CustomProperties),
		]);
		let resting = getComputedStyle(badge(host, "/archive"));
		let current = getComputedStyle(badge(host, "/inbox"));

		expect(resting.backgroundColor).toBe("rgb(10, 11, 12)");
		expect(resting.color).toBe("rgb(13, 14, 15)");
		expect(current.backgroundColor).toBe("rgb(16, 17, 18)");
		expect(current.color).toBe("rgb(19, 20, 21)");
	});

	test("draws the current row's badge in the resting colours until told otherwise", () => {
		let host = mount([
			raw({
				"--ui-sidebar-badge-bg": "rgb(10, 11, 12)",
				"--ui-sidebar-badge-fg": "rgb(13, 14, 15)",
			} satisfies Sidebar.CustomProperties),
		]);
		let current = getComputedStyle(badge(host, "/inbox"));

		expect(current.backgroundColor).toBe("rgb(10, 11, 12)");
		expect(current.color).toBe("rgb(13, 14, 15)");
	});
});

/** Mounts a rail beside a page in a provider with no height of its own. */
function mountShell(variant: Sidebar.Variant): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(
		<Sidebar.Provider>
			<Sidebar variant={variant} collapsible="none">
				<Sidebar.Content>
					<Sidebar.Separator />
				</Sidebar.Content>
			</Sidebar>
			<Sidebar.Inset>Page</Sidebar.Inset>
		</Sidebar.Provider>,
		{ container: host },
	);
	return host;
}

describe("Sidebar beside a page", () => {
	test("reaches the bottom of a provider that has only its minimum height", () => {
		let host = mountShell("sidebar");
		let provider = host.querySelector('[data-slot="provider"]')!.getBoundingClientRect();
		let rail = host.querySelector('[data-slot="sidebar"]')!.getBoundingClientRect();

		expect(provider.height).toBe(window.innerHeight);
		expect(rail.height).toBe(provider.height);
	});

	test("keeps a floating rail's margin on every side", () => {
		let host = mountShell("floating");
		let provider = host.querySelector('[data-slot="provider"]')!.getBoundingClientRect();
		let rail = host.querySelector('[data-slot="sidebar"]')!.getBoundingClientRect();

		expect(rail.top - provider.top).toBe(8);
		expect(provider.bottom - rail.bottom).toBe(8);
	});

	test("centers a separator between the rail's edges", () => {
		let host = mountShell("sidebar");
		let separator = host.querySelector('[data-slot="separator"]')!;
		let content = separator.parentElement!.getBoundingClientRect();
		let line = separator.getBoundingClientRect();

		let viewport = separator.parentElement!;
		expect(line.left - content.left).toBe(16);
		expect(content.left + viewport.clientWidth - line.right).toBe(16);
	});
});

describe("Sidebar.Rail", () => {
	test("draws its line down the middle of its strip in a right-to-left page", async () => {
		await page.viewport(1280, 800);
		rightToLeft();
		mounted = render(
			<Sidebar.Provider>
				<Sidebar>
					<Sidebar.Rail htmlFor="toggle" />
				</Sidebar>
				<Sidebar.Inset>Page</Sidebar.Inset>
			</Sidebar.Provider>,
		);
		let rail = document.querySelector('[data-slot="rail"]')!;

		expect(offCentre(rail, "::after")).toBeCloseTo(0, 1);
	});
});
