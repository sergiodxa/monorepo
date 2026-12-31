/**
 * Renders the docs page header in a real browser: the trail marks the current page, the
 * title is the page's only `<h1>`, the date is a machine-readable `<time>`, parts land in
 * place in the order written, and a long unbroken title fits 320px with the current crumb dropped.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { DocsPageHeader } from "./docs-page-header.js";

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 720): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** A header with every part written. */
function full(): JSX.Element {
	return (
		<DocsPageHeader>
			<DocsPageHeader.Crumbs aria-label="Breadcrumb">
				<DocsPageHeader.Crumb href="/docs">Docs</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb>Packages</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb current>@sdxc/http-cache-control-middleware</DocsPageHeader.Crumb>
			</DocsPageHeader.Crumbs>
			<DocsPageHeader.Title mono>@sdxc/http-cache-control-middleware</DocsPageHeader.Title>
			<DocsPageHeader.Description>
				Sets Cache-Control on every response from one declared policy.
			</DocsPageHeader.Description>
			<p data-testid="notice">Available on the Team plan</p>
			<DocsPageHeader.Meta>
				<DocsPageHeader.Updated>
					Last updated <time dateTime="2026-10-12">Oct 12, 2026</time>
				</DocsPageHeader.Updated>
				<button type="button">Copy page</button>
			</DocsPageHeader.Meta>
		</DocsPageHeader>
	);
}

beforeEach(async () => {
	await page.viewport(1024, 768);
});

afterEach(() => {
	document.body.replaceChildren();
});

describe("DocsPageHeader", () => {
	test("links every crumb but the last, which marks the current page", () => {
		let host = mount(full());
		let nav = host.querySelector("nav")!;
		let links = [...nav.querySelectorAll("a")];

		expect(nav.getAttribute("aria-label")).toBe("Breadcrumb");
		expect(links[0]?.getAttribute("href")).toBe("/docs");
		expect(links[1]?.hasAttribute("href")).toBe(false);
		expect(links[2]?.getAttribute("aria-current")).toBe("page");
		expect(links[2]?.hasAttribute("href")).toBe(false);
	});

	test("titles the page with its one h1 and keeps the slots in reading order", () => {
		let host = mount(full());
		let order = [...host.querySelectorAll("header > *")].map(
			(element) => element.getAttribute("data-slot") ?? element.getAttribute("data-testid"),
		);

		expect(host.querySelectorAll("h1")).toHaveLength(1);
		expect(order).toEqual([
			"breadcrumbs",
			"docs-page-header-title",
			"docs-page-header-description",
			"notice",
			"docs-page-header-meta",
		]);
	});

	test("renders the date as a machine-readable time beside the actions", () => {
		let host = mount(full());
		let time = host.querySelector("time")!;
		let meta = host.querySelector('[data-slot="docs-page-header-meta"]')!;

		expect(time.getAttribute("datetime")).toBe("2026-10-12");
		expect(time.textContent).toBe("Oct 12, 2026");
		expect(meta.querySelector("button")?.textContent).toBe("Copy page");
	});

	test("omits the trail and meta row when given neither", () => {
		let host = mount(
			<DocsPageHeader>
				<DocsPageHeader.Title>Alerts</DocsPageHeader.Title>
			</DocsPageHeader>,
		);

		expect(host.querySelector("header")!.children).toHaveLength(1);
		expect(host.querySelector("nav")).toBeNull();
		expect(host.querySelector('[data-slot="docs-page-header-meta"]')).toBeNull();
	});

	test("keeps a lone current crumb at 320px", async () => {
		await page.viewport(320, 640);
		let host = mount(
			<DocsPageHeader>
				<DocsPageHeader.Crumbs aria-label="Breadcrumb">
					<DocsPageHeader.Crumb current>Docs</DocsPageHeader.Crumb>
				</DocsPageHeader.Crumbs>
			</DocsPageHeader>,
			288,
		);

		expect(getComputedStyle(host.querySelector("li")!).display).not.toBe("none");
	});

	test("draws a title alone in the sans face", () => {
		let host = mount(<DocsPageHeader.Title>Alone</DocsPageHeader.Title>);

		expect(getComputedStyle(host.querySelector("h1")!).fontFamily).not.toContain("mono");
	});

	test("fits a long unbroken title at 320px and drops the current crumb", async () => {
		await page.viewport(320, 640);
		let host = mount(full(), 288);
		let crumbs = host.querySelectorAll("li");

		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
		expect(host.querySelector("h1")!.scrollWidth).toBeLessThanOrEqual(288);
		expect(getComputedStyle(crumbs[2]!).display).toBe("none");
		expect(getComputedStyle(crumbs[0]!).display).not.toBe("none");
	});
});

describe("DocsPageHeader crumb separators", () => {
	/** What is drawn after each crumb a reader can see. */
	function separators(host: HTMLElement): boolean[] {
		return [...host.querySelectorAll("li")]
			.filter((crumb) => getComputedStyle(crumb).display !== "none")
			.map((crumb) => {
				let mark = getComputedStyle(crumb, "::after");
				return mark.content !== "none" && mark.display !== "none";
			});
	}

	test("separates crumbs, with none after the last one shown", () => {
		expect(separators(mount(full(), 720))).toEqual([true, true, false]);
		document.body.replaceChildren();
		expect(separators(mount(full(), 340))).toEqual([true, false]);
	});
});
