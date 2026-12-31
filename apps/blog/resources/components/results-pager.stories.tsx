/**
 * The pager under a listing: on its first page, in the middle of a long list, and with two pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ResultsPager } from "~/resources/components/results-pager";

/** A link to one page of a search, as the pager lists it. */
function page(number: number, current = false) {
	return { type: "page" as const, page: number, href: `/search?q=remix&page=${number}`, current };
}

export default {
	firstPage: () => (
		<ResultsPager
			label="Search results pages"
			pager={{
				prev: null,
				next: "/search?q=remix&page=2",
				items: [page(1, true), page(2), page(3), { type: "gap" }, page(12)],
			}}
		/>
	),
	middlePage: () => (
		<ResultsPager
			label="Search results pages"
			pager={{
				prev: "/search?q=remix&page=6",
				next: "/search?q=remix&page=8",
				items: [
					page(1),
					{ type: "gap" },
					page(6),
					page(7, true),
					page(8),
					{ type: "gap" },
					page(12),
				],
			}}
		/>
	),
	lastOfTwo: () => (
		<ResultsPager
			label="Search results pages"
			pager={{ prev: "/search?q=remix", next: null, items: [page(1), page(2, true)] }}
		/>
	),
} satisfies Stories;
