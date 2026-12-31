/**
 * The bars above and below a CMS table: with tabs, search and sort, searched, with the sort menu
 * open, with search alone, and the page range at each end of a list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CMSPane, listUrl } from "~/app/test/stories-cms";
import { CmsFilterBar, CmsPagination } from "~/resources/components/cms-list-bars";
import { SORT_OPTIONS } from "~/resources/views/cms/list";
import routes from "~/routes/web";

const LIST = routes.cms.articles.index.href();

const SEARCH = { label: "Search articles", placeholder: "Search by title or slug…" };

const TABS = [
	{ label: "All", count: 1212, href: LIST, current: true },
	{ label: "Published", count: 1210, href: `${LIST}?status=published` },
	{ label: "Scheduled", count: 2, href: `${LIST}?status=scheduled` },
];

export default {
	everything: () => (
		<CMSPane>
			<CmsFilterBar
				id="filters"
				url={listUrl(LIST)}
				tabs={TABS}
				search={SEARCH}
				sort={SORT_OPTIONS}
			/>
		</CMSPane>
	),
	searched: () => (
		<CMSPane>
			<CmsFilterBar
				id="filters"
				url={listUrl(LIST, "?q=streaming&sort=title")}
				tabs={TABS}
				search={SEARCH}
				sort={SORT_OPTIONS}
			/>
		</CMSPane>
	),
	sortMenu: () => (
		<CMSPane>
			<div data-story-press="[data-slot=filter-bar-options]">
				<CmsFilterBar
					id="filters"
					url={listUrl(LIST)}
					tabs={TABS}
					search={SEARCH}
					sort={SORT_OPTIONS}
				/>
			</div>
		</CMSPane>
	),
	searchAlone: () => (
		<CMSPane>
			<CmsFilterBar id="filters" url={listUrl(LIST)} search={SEARCH} />
		</CMSPane>
	),
	pages: () => (
		<CMSPane>
			<CmsPagination
				target="table"
				pagination={{ summary: "1–50 of 1,212", next: `${LIST}?page=2` }}
			/>
			<CmsPagination
				target="table"
				pagination={{
					summary: "51–100 of 1,212",
					previous: LIST,
					next: `${LIST}?page=3`,
				}}
			/>
			<CmsPagination target="table" pagination={{ summary: "1–3 of 3" }} />
		</CMSPane>
	),
} satisfies Stories;
