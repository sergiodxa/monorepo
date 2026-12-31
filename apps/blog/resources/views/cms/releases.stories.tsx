/**
 * The weekly releases posts in the CMS: the list, before the first week, and one week's editor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { listUrl, SCHEDULED_AT } from "~/app/test/stories-cms";
import { CMSReleasesEditView, CMSReleasesIndexView } from "~/resources/views/cms/releases";
import routes from "~/routes/web";

const LIST = routes.cms.releases.index.href();

/** One week's row. */
function week(slug: string, publishedAt: string, preview = false): CMSReleasesIndexView.Item {
	return {
		id: slug,
		title: "Weekly releases",
		slug,
		preview,
		publishedAt,
		publicHref: routes.post.href({ postType: "releases", postSlug: slug }),
		shareHref: "https://x.com/intent/post?text=Weekly%20releases",
		href: routes.cms.releases.edit.href({ id: slug }),
		deleteAction: routes.cms.releases.destroy.href({ id: slug }),
	};
}

const ITEMS = [
	week("2099-w01", SCHEDULED_AT, true),
	week("2026-w49", "2026-12-04T12:00:00.000Z"),
	week("2026-w48", "2026-11-27T12:00:00.000Z"),
];

export default {
	list: () => renderPage(CMSReleasesIndexView, { url: listUrl(LIST), items: ITEMS }),
	firstRun: () => renderPage(CMSReleasesIndexView, { url: listUrl(LIST), items: [] }),
	edit: () =>
		renderPage(CMSReleasesEditView, {
			title: "Edit 2026-w49",
			description: "Editing the releases post at",
			slug: "2026-w49",
			publicHref: routes.post.href({ postType: "releases", postSlug: "2026-w49" }),
			action: routes.cms.releases.update.href({ id: "2026-w49" }),
			deleteAction: routes.cms.releases.destroy.href({ id: "2026-w49" }),
			preview: false,
			shareHref: "https://x.com/intent/post?text=Weekly%20releases",
			values: {
				title: "Weekly releases",
				content:
					"## @sdxc/jwt 2026.12.4\n\n- [Add ES512 signing keys](https://example.com/a)\n- Fix a token whose `exp` is a string\n\n## @sdxc/dates 2026.12.2\n\n- Read a week number in either form\n",
			},
		}),
} satisfies Stories;
