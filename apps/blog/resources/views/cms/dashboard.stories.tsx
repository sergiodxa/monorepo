/**
 * The CMS dashboard: with queues waiting on the author, with nothing waiting on a new site, and
 * back from clearing the cache, which worked or did not; and its New menu open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { CMSPane } from "~/app/test/stories-cms";
import { CMSDashboardView, NewMenu } from "~/resources/views/cms/dashboard";

const STATS = { articles: 212, tutorials: 148, likes: 1894, glossary: 37 };

const NO_QUEUES = { webmentions: 0, bookmarks: 0 };

export default {
	queuesWaiting: () =>
		renderPage(CMSDashboardView, { stats: STATS, queues: { webmentions: 12, bookmarks: 3 } }),
	newSite: () =>
		renderPage(CMSDashboardView, {
			stats: { articles: 0, tutorials: 0, likes: 0, glossary: 0 },
			queues: NO_QUEUES,
		}),
	cacheCleared: () =>
		renderPage(CMSDashboardView, { stats: STATS, queues: NO_QUEUES, purgeResult: "ok" }),
	cacheNotCleared: () =>
		renderPage(CMSDashboardView, { stats: STATS, queues: NO_QUEUES, purgeResult: "failed" }),
	newMenu: () => (
		<CMSPane>
			<div data-story-press="button">
				<NewMenu />
			</div>
		</CMSPane>
	),
} satisfies Stories;
