/**
 * The menu a docs page offers for its text: closed and open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import PageActions from "~/resources/components/page-actions";

/** Where the menu sends the reader. */
const LINKS = {
	markdownHref: "/docs/sdxc/deploy.md",
	markdownUrl: "https://sdxc.dev/docs/sdxc/deploy.md",
	sourceUrl: "https://github.com/sergiodxa/monorepo",
};

export default {
	closed: () => <PageActions {...LINKS} />,
	open: () => (
		<div data-story-press="[popovertarget], [commandfor]" style={{ minBlockSize: "20rem" }}>
			<PageActions {...LINKS} />
		</div>
	),
} satisfies Stories;
