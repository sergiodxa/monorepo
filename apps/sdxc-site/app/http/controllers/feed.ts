/**
 * `GET /rss.xml` — what has been written here, newest first, so a reader can follow the
 * documentation without visiting it. The guides are the dated content: each carries a
 * `lastUpdated` its author wrote, which is a real date for a real edit. Data the RSS writer
 * refuses is logged and answered with a 500.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { text, xml } from "@sdxc/http/response";
import { currentLog } from "@sdxc/logger";
import { isFailure } from "@sdxc/result";
import { RSS } from "@sdxc/rss";
import { createAction } from "remix/router";

import { withBundleCache } from "~/app/http/caching";
import { guideHref, listEveryGuide } from "~/app/services/docs";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from "~/config/constants";
import routes from "~/routes/web";

/** One dated guide, flattened out of its section so the whole set can be ordered by date. */
interface Entry {
	title: string;
	description: string;
	href: string;
	section: string;
	publishedAt: Date;
}

export default createAction(routes.feed, async (ctx) => {
	return await withBundleCache(ctx.request, async () => {
		let entries: Entry[] = [];

		for (let guide of await listEveryGuide()) {
			let { description, lastUpdated, section, title } = guide.frontmatter;
			if (!lastUpdated) continue;

			let publishedAt = new Date(lastUpdated);
			if (Number.isNaN(publishedAt.getTime())) continue;

			entries.push({
				title,
				description,
				section: guide.site === null ? section.title : `@sdxc/${guide.site} › ${section.title}`,
				href: absoluteUrl(guideHref(guide)),
				publishedAt,
			});
		}

		entries.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());

		let feed = RSS.stringify({
			channel: {
				title: `${SITE_NAME} documentation`,
				description: SITE_DESCRIPTION,
				link: absoluteUrl(routes.home.href()),
				language: "en",
				lastBuildDate: entries[0]?.publishedAt.toUTCString(),
				atomLink: {
					href: absoluteUrl(routes.feed.href()),
					rel: "self",
					type: "application/rss+xml",
				},
			},
			items: entries.map((entry) => ({
				guid: { value: entry.href, isPermaLink: true },
				title: entry.title,
				description: entry.description,
				link: entry.href,
				category: [entry.section],
				pubDate: entry.publishedAt.toUTCString(),
			})),
		});

		if (isFailure(feed)) {
			currentLog()?.fail(feed.error, { feed: routes.feed.href() });
			return text("Internal Server Error", { status: 500 });
		}

		return xml(feed.data);
	});
});
