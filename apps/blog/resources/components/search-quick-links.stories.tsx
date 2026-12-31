/**
 * The links the search dialog offers before anything is typed, on any page and on one of the
 * pages they lead to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { SearchQuickLinks } from "~/resources/components/search-quick-links";

export default {
	anywhere: () => <SearchQuickLinks />,
	onArticles: () => <SearchQuickLinks currentPath="/articles" />,
} satisfies Stories;
