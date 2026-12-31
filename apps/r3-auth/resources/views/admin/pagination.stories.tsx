/**
 * The page links under a list: at either end and in the middle of a long one, and with few enough
 * pages to show them all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Pagination } from "@sdxc/pagination";

import type { AdminView } from "~/app/http/view-models/admin";

import { STORY_CONTEXT } from "~/app/test/stories";
import ListPagination from "~/resources/views/admin/pagination";

const { t } = STORY_CONTEXT.intl;

/** How many records one page of a list holds. */
const PAGE_SIZE = 10;

/** The links of one page of a list of `total` records at `path`. */
export function paginationOf(path: string, page: number, total: number): AdminView.Pagination {
	let pagination = new Pagination({ page, perPage: PAGE_SIZE, total });
	let hrefOf = (number: number | null) =>
		number === null ? undefined : `${path}?page=${String(number)}`;

	return {
		label: t("admin.pagination.label"),
		previous: { label: t("admin.pagination.previous"), href: hrefOf(pagination.prev) },
		next: { label: t("admin.pagination.next"), href: hrefOf(pagination.next) },
		pages: pagination.series().map((item) =>
			item.type === "gap"
				? item
				: {
						type: "page",
						number: item.page,
						href: `${path}?page=${String(item.page)}`,
						current: item.current,
					},
		),
		status: t("admin.pagination.status", { page: pagination.page, pages: pagination.pages }),
		visible: pagination.pages > 1,
	};
}

export default {
	first: () => <ListPagination pagination={paginationOf("/admin/subjects", 1, 184)} />,
	middle: () => <ListPagination pagination={paginationOf("/admin/subjects", 9, 184)} />,
	last: () => <ListPagination pagination={paginationOf("/admin/subjects", 19, 184)} />,
	fewPages: () => <ListPagination pagination={paginationOf("/admin/clients", 2, 24)} />,
} satisfies Stories;
