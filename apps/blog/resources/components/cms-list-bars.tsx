/**
 * The toolbar and footer every CMS list draws, assembled from `@sdxc/ui/app`'s filter bar and
 * selection bar parts: status tabs, search and a sort menu above the table, and the page range
 * with its links below it. Each list hands over its data and the copy stays here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { FilterBar } from "@sdxc/ui/app/filter-bar";
import { SelectionBar } from "@sdxc/ui/app/selection-bar";

/** The locale every CMS count is written in. */
const LOCALE = "en-US";

/** A status tab: its text, its count under the current search, its link and whether it is open. */
export interface CmsTab {
	label: string;
	count?: number;
	href: string;
	current?: boolean;
}

/** The sort menu a list offers; the default order drops the parameter. */
export interface CmsSort {
	label: string;
	defaultValue: string;
	options: { value: string; label: string }[];
}

/** A page's range text and the links either side of it; a missing link draws disabled. */
export interface CmsPage {
	summary: string;
	previous?: string;
	next?: string;
}

/** Props accepted by {@link CmsFilterBar}. */
export interface CmsFilterBarProps {
	/** The bar's id; its search field is `${id}-search`, which a list's `/` key focuses. */
	id: string;
	url: URL;
	tabs?: CmsTab[];
	search: { label: string; placeholder: string };
	sort?: CmsSort;
}

/**
 * A CMS list's toolbar: status tabs, search and, when the list sorts, a View menu of orders,
 * with the search query as a chip and "Clear filters" under it.
 *
 * @param handle Runtime handle carrying the list's tabs, search and sort.
 * @returns The render function producing the bar.
 * @example <CmsFilterBar id="articles-filter" url={query.url} search={{ label: "Search articles", placeholder: "Search…" }} />
 */
export function CmsFilterBar(handle: Handle<CmsFilterBarProps>) {
	return () => {
		let { id, url, tabs, search, sort } = handle.props;
		return (
			<FilterBar id={id} url={url} locale={LOCALE}>
				<FilterBar.Toolbar aria-label="Filter">
					{tabs?.length ? (
						<FilterBar.Tabs aria-label="Status">
							{tabs.map((tab) => (
								<FilterBar.Tab href={tab.href} count={tab.count} current={tab.current}>
									{tab.label}
								</FilterBar.Tab>
							))}
						</FilterBar.Tabs>
					) : null}
					<FilterBar.Search aria-label={search.label} placeholder={search.placeholder} />
					{sort ? (
						<>
							<FilterBar.ViewTrigger>View</FilterBar.ViewTrigger>
							<FilterBar.ViewMenu aria-label="View">
								<FilterBar.Sort defaultValue={sort.defaultValue}>
									<FilterBar.SortLabel>{sort.label}</FilterBar.SortLabel>
									{sort.options.map((option) => (
										<FilterBar.SortOption value={option.value}>{option.label}</FilterBar.SortOption>
									))}
								</FilterBar.Sort>
							</FilterBar.ViewMenu>
						</>
					) : null}
				</FilterBar.Toolbar>
				<FilterBar.Chips isLabel="is" isAnyOfLabel="is any of" removeLabel="Remove">
					<FilterBar.Clear>Clear filters</FilterBar.Clear>
				</FilterBar.Chips>
			</FilterBar>
		);
	};
}

/** Props accepted by {@link CmsPagination}. */
export interface CmsPaginationProps {
	/** The `id` of the region holding the table, which the bar watches. */
	target: string;
	pagination: CmsPage;
}

/**
 * A CMS list's footer: the page range with previous and next links. The lists select nothing,
 * so the bar carries no actions.
 *
 * @param handle Runtime handle carrying the table's id and the page.
 * @returns The render function producing the footer.
 * @example <CmsPagination target="articles-table" pagination={page.pagination} />
 */
export function CmsPagination(handle: Handle<CmsPaginationProps>) {
	return () => {
		let { target, pagination } = handle.props;
		return (
			<SelectionBar
				target={target}
				locale={LOCALE}
				aria-label="Pages"
				selectedLabel="{count} selected"
				clearedLabel="Selection cleared"
			>
				<SelectionBar.Pagination>
					<SelectionBar.Summary>{pagination.summary}</SelectionBar.Summary>
					<SelectionBar.Previous href={pagination.previous} aria-label="Previous page" />
					<SelectionBar.Next href={pagination.next} aria-label="Next page" />
				</SelectionBar.Pagination>
			</SelectionBar>
		);
	};
}
