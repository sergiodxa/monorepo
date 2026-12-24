/**
 * The pages of a category, which nobody maintains by hand: as a list, or as a table of what their infoboxes
 * say, one row a page. Its headings are the labels of the rows, so they are translated with the pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { grid } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { textAlign, weight } from "@sdxc/u/typography";

import type { PageSummary } from "../../types.js";

import { categoryNames, visibleRow } from "../lists.js";
import { ArticleScope } from "../scope.js";

import { PageEntry } from "./page-entry.js";

/** Types of {@link PageList}. */
export namespace PageList {
	/** The attributes of `<page-list category="Enemies" columns={["role", "life"]} />`. */
	export interface Props {
		/** A category, or several whose pages in common are listed. */
		category: string | string[];
		/** The ids of infobox rows, each a column. */
		columns?: string[];
		/** Marks the table for the script that sorts it, with the words its buttons use. */
		"data-wiki-sortable"?: string;
		children?: RemixNode;
	}
}

/** Draws the pages, or says that there are none yet. */
export function PageList(handle: Handle<PageList.Props>) {
	return () => {
		let { category, columns = [], "data-wiki-sortable": sortable } = handle.props;
		let scope = handle.context.get(ArticleScope);
		let categories = categoryNames(category);
		let pages = scope.pages(categories);

		if (pages.length === 0) {
			return <p mix={[fg("neutral")]}>{scope.translate("list.emptyCategory")}</p>;
		}

		if (columns.length > 0) {
			let [only, ...others] = categories;
			let title =
				only !== undefined && others.length === 0
					? scope.category(only).title
					: scope.translate("list.pages");
			return <Table title={title} pages={pages} columns={columns} sortable={sortable} />;
		}

		return (
			<ul
				data-wiki-page-list
				mix={[
					grid(),
					m(0),
					when("&&", p(0)),
					raw({
						gridTemplateColumns: "repeat(auto-fill, minmax(min(12rem, 100%), 1fr))",
						columnGap: "1rem",
					}),
					when("&&", raw({ listStyleType: "none" })),
				]}
			>
				{pages.map((page) => (
					<li key={page.slug} data-slot="wiki-page" mix={[when("&&", m(0))]}>
						<PageEntry page={page} />
					</li>
				))}
			</ul>
		);
	};
}

/** What {@link Table} draws. */
interface TableProps {
	/** Heads the column of pages. */
	title: string;
	pages: PageSummary[];
	columns: string[];
	sortable?: string;
}

/** Whether a page's infobox has a row of any of the columns, one marked as a spoiler included. */
function hasRowOf({ infobox }: PageSummary, columns: string[]): boolean {
	return (infobox?.groups ?? []).some((group) => group.rows.some(({ id }) => columns.includes(id)));
}

/**
 * The table, plain so it looks like the tables written around it. A column no page fills is left out, and so
 * is a page with none of the columns, such as the category's introduction. A spoiler is an empty cell.
 */
function Table(handle: Handle<TableProps>) {
	return () => {
		let { title, pages, columns, sortable } = handle.props;
		let scope = handle.context.get(ArticleScope);
		let compared = pages.filter((page) => hasRowOf(page, columns));
		let listed = compared.length === 0 ? pages : compared;
		let headed = columns.flatMap((id) => {
			let label = labelOf(pages, id, scope.language);
			return label === undefined ? [] : [{ id, label }];
		});

		return (
			<table data-wiki-sortable={sortable} data-wiki-page-list>
				<thead>
					<tr>
						<th scope="col">{title}</th>
						{headed.map(({ id, label }) => (
							<th key={id} scope="col">
								{label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{listed.map((page) => (
						<tr key={page.slug}>
							<th
								scope="row"
								mix={[
									textAlign("start"),
									weight("normal"),
									raw({ minInlineSize: "8rem", verticalAlign: "middle" }),
								]}
							>
								<PageEntry page={page} />
							</th>
							{headed.map(({ id }) => {
								let row = visibleRow(page, id);
								return (
									<td key={id} lang={page.language} mix={[raw({ verticalAlign: "middle" })]}>
										{row === undefined ? null : scope.inline(row.value)}
									</td>
								);
							})}
						</tr>
					))}
				</tbody>
			</table>
		);
	};
}

/** The label pages give a row, taken from one in the reader's language where there is any. */
function labelOf(pages: PageSummary[], id: string, language: string): string | undefined {
	let translated = pages.filter((page) => page.language === language);
	for (let page of [...translated, ...pages]) {
		let row = visibleRow(page, id);
		if (row !== undefined) return row.label;
	}
	return undefined;
}
