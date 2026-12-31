/**
 * Drives the stats page's package table in a real browser: pressing a header re-sorts the
 * rows in place and writes the order into the address, and the header row stays pinned to
 * the bottom of the sticky site header while the page scrolls past the table.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "remix/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { PackageRow, StatsQuery } from "~/resources/components/package-table";

import PackageTable from "~/resources/components/package-table";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** The query a plain visit to the page renders with. */
const QUERY: StatsQuery = { range: "90", sort: "week", package: null };

/** A package with the given counts and every other figure filled in plainly. */
function row(directory: string, last7: number, total: number): PackageRow {
	return {
		directory,
		name: `@sdxc/${directory}`,
		trend: [1, 2, 3],
		last7,
		growth7: null,
		last30: last7,
		total,
		jsdelivr30: 0,
		latest: "2026.10.30",
		latestShare: 1,
		versions: 1,
		unpackedSize: 1024,
	};
}

/** The package names in the order the table lists them. */
function order(host: HTMLElement): string[] {
	return Array.from(host.querySelectorAll("tbody tr td:first-child a"), (link) => link.textContent);
}

/** Mounts the table with `rows` and returns its host. */
function mount(rows: PackageRow[]): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	render(<PackageTable rows={rows} query={QUERY} />, { container: host });
	return host;
}

beforeEach(async () => {
	await page.viewport(1280, 600);
	history.replaceState(null, "", "/stats");
});

afterEach(() => {
	document.body.replaceChildren();
	window.scrollTo(0, 0);
});

describe("PackageTable", () => {
	test("re-sorts in place and writes the order into the address", async () => {
		let host = mount([row("cache", 9, 10), row("zip", 1, 50)]);
		expect(order(host)).toEqual(["cache", "zip"]);

		let total = Array.from(host.querySelectorAll("th a")).find((link) =>
			link.textContent?.includes("Total"),
		);
		if (!(total instanceof HTMLAnchorElement)) throw new Error("missing the Total header");
		total.click();
		await new Promise((resolve) => requestAnimationFrame(resolve));

		expect(order(host)).toEqual(["zip", "cache"]);
		expect(location.pathname + location.search).toBe("/stats?sort=total");
		expect(total.closest("th")?.getAttribute("aria-sort")).toBe("descending");
		expect(host.querySelector('a[href="/stats?sort=total&package=zip"]')).not.toBeNull();
	});

	test("shows each package's jsDelivr hits beside its npm downloads", () => {
		let host = mount([{ ...row("cache", 1, 1), jsdelivr30: 1234 }]);
		let headers = Array.from(host.querySelectorAll("th"), (cell) => cell.textContent);
		let column = headers.indexOf("jsDelivr");

		expect(column).toBeGreaterThan(-1);
		expect(host.querySelectorAll("tbody td")[column]?.textContent).toBe("1,234");
	});

	test("leaves the jsDelivr column out while no package has hits", () => {
		let host = mount([row("cache", 1, 1), row("zip", 2, 2)]);
		let headers = Array.from(host.querySelectorAll("th"), (cell) => cell.textContent);

		expect(headers).not.toContain("jsDelivr");
		expect(host.querySelectorAll("tbody tr:first-child td")).toHaveLength(headers.length);
	});

	test("keeps every header on one line", () => {
		let host = mount([{ ...row("cache", 1, 1), jsdelivr30: 5 }]);

		for (let header of host.querySelectorAll("th")) {
			let walker = document.createTreeWalker(header, NodeFilter.SHOW_TEXT);
			let tops = new Set<number>();
			for (let node = walker.nextNode(); node; node = walker.nextNode()) {
				let range = document.createRange();
				range.selectNodeContents(node);
				for (let rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
			}
			expect([header.textContent, tops.size]).toEqual([header.textContent, 1]);
		}
	});

	test("sizes the package column to its longest name", () => {
		let host = mount([row("catch-response-middleware", 1, 1), row("zip", 2, 2)]);
		let column = host.querySelector("th");
		let longest = Array.from(host.querySelectorAll("tbody td:first-child a")).reduce(
			(widest, link) => Math.max(widest, link.getBoundingClientRect().width),
			0,
		);
		if (!column) throw new Error("missing the package column");
		let padding =
			parseFloat(getComputedStyle(column).paddingInlineStart) +
			parseFloat(getComputedStyle(column).paddingInlineEnd);
		let cell = host.querySelector("tbody td:first-child");
		let cellPadding = cell
			? parseFloat(getComputedStyle(cell).paddingInlineStart) +
				parseFloat(getComputedStyle(cell).paddingInlineEnd)
			: 0;

		expect(column.getBoundingClientRect().width).toBeLessThanOrEqual(
			Math.max(longest + cellPadding, padding) + 2,
		);
	});

	test("keeps the header row under the site header while the rows scroll past", async () => {
		let rows = Array.from({ length: 60 }, (_, index) => row(`pkg-${index}`, 60 - index, 1));
		let host = mount(rows);
		let head = host.querySelector("thead");
		if (!head) throw new Error("missing the header row");

		window.scrollTo(0, 800);
		await new Promise((resolve) => requestAnimationFrame(resolve));

		let siteHeader = parseFloat(getComputedStyle(document.documentElement).fontSize) * 4 + 1;
		expect(Math.round(head.getBoundingClientRect().top)).toBe(siteHeader);
	});

	test("scrolls sideways inside its frame on a narrow screen", async () => {
		await page.viewport(480, 600);
		let host = mount([row("cache", 1, 1)]);
		let frame = host.querySelector("table")?.parentElement;
		if (!frame) throw new Error("missing the table frame");

		expect(getComputedStyle(frame).overflowX).toBe("auto");
		expect(frame.scrollWidth).toBeGreaterThan(frame.clientWidth);
	});
	test("leaves the header row above the first package on a narrow screen", async () => {
		await page.viewport(390, 600);
		let host = mount([row("cache", 2, 2), row("zip", 1, 1)]);
		let head = host.querySelector("thead");
		let first = host.querySelector("tbody tr");
		if (!head || !first) throw new Error("missing the table's rows");

		expect(head.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			first.getBoundingClientRect().top + 1,
		);
	});
});
