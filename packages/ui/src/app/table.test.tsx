/**
 * Tests for {@link Table}'s numeric opt-in and sortable headers, asserted over
 * `renderToString` output: numeric cells line their digits up down a column, and
 * a sort link fills its header cell so the whole cell answers a click.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { Table } from "./table.js";

describe("Table.Cell", () => {
	test("marks a numeric cell and sets it in end-aligned tabular figures", async () => {
		let html = String(await renderToString(<Table.Cell numeric>1,240</Table.Cell>));

		expect(html).toMatch(/<td[^>]*data-numeric=""/);
		expect(html).toContain("font-variant-numeric: tabular-nums");
		expect(html).toContain("text-align: end");
	});

	test("leaves a plain cell unmarked", async () => {
		let html = String(await renderToString(<Table.Cell>Ada</Table.Cell>));

		expect(html).not.toMatch(/<td[^>]*data-numeric/);
	});
});

describe("Table.Column", () => {
	test("end-aligns a numeric column unless align says otherwise", async () => {
		let numeric = String(await renderToString(<Table.Column numeric>Amount</Table.Column>));
		let centered = String(
			await renderToString(
				<Table.Column numeric align="center">
					Amount
				</Table.Column>,
			),
		);

		expect(numeric).toMatch(/<th[^>]*data-align="end"/);
		expect(numeric).toMatch(/<th[^>]*data-numeric=""/);
		expect(centered).toMatch(/<th[^>]*data-align="center"/);
	});

	test("moves a sortable header's padding onto its link, so the whole cell is the target", async () => {
		let html = String(
			await renderToString(
				<Table.Column sortDirection="ascending">
					<Table.SortLink href="?sort=name">Name</Table.SortLink>
				</Table.Column>,
			),
		);

		let [, thClasses] = html.match(/<th[^>]*class="([^"]*)"/) ?? [];
		let [, linkClasses] = html.match(/<a[^>]*class="([^"]*)"/) ?? [];
		let paddingClass = html.match(/\.(rmxc-[\w-]+) \{\s*padding-inline: 1rem;/)?.[1];

		expect(paddingClass).toBeDefined();
		expect(linkClasses?.split(" ")).toContain(paddingClass);
		expect(thClasses?.split(" ")).not.toContain(paddingClass);
		expect(html).toContain('aria-sort="ascending"');
	});

	test("draws the unsorted indicator on a sortable column that is not the active key", async () => {
		let html = String(
			await renderToString(
				<Table.Column sortDirection="none">
					<Table.SortLink href="?sort=name">Name</Table.SortLink>
				</Table.Column>,
			),
		);
		expect(html).toContain('aria-sort="none"');
		expect(html).toContain("<svg");
	});

	test("puts the next page's link in a row spanning every column", async () => {
		let html = String(
			await renderToString(
				<table>
					<tbody>
						<Table.LoadMore colSpan={3}>
							<Table.LoadMoreLink href="?page=2">Load more</Table.LoadMoreLink>
						</Table.LoadMore>
					</tbody>
				</table>,
			),
		);
		expect(html).toMatch(/<td colspan="3"[^>]*><a[^>]*href="\?page=2"/);
	});
});
