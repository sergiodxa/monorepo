/**
 * The search input with no box of its own, empty and with a query, in the row that holds it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { SearchIcon } from "@sdxc/icons";

import { QuietSearchInput, QuietSearchRow } from "~/resources/components/quiet-search-input";

export default {
	empty: () => (
		<QuietSearchRow lead={<SearchIcon size={18} />}>
			<QuietSearchInput type="search" aria-label="Search" placeholder="Search the blog" />
		</QuietSearchRow>
	),
	withQuery: () => (
		<QuietSearchRow lead={<SearchIcon size={18} />}>
			<QuietSearchInput type="search" aria-label="Search" defaultValue="streaming html" />
		</QuietSearchRow>
	),
} satisfies Stories;
