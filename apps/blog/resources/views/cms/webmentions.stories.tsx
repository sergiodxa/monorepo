/**
 * The Webmention moderation queue: each kind of mention waiting, the approved and rejected queues
 * with their own decisions, an empty queue and a search with no match.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { listUrl, UNBROKEN } from "~/app/test/stories-cms";
import { CMSWebmentionsView } from "~/resources/views/cms/webmentions";
import routes from "~/routes/web";

const LIST = routes.cms.webmentions.index.href();

const COUNTS: CMSWebmentionsView.Counts = { pending: 3, approved: 418, rejected: 9 };

/** One mention of an article, a like with no text unless `overrides` says so. */
function mention(
	id: string,
	overrides: Partial<CMSWebmentionsView.Item> = {},
): CMSWebmentionsView.Item {
	return {
		id,
		kind: "like",
		source: `https://garden.example.com/${id}`,
		sourceHost: "garden.example.com",
		target: "https://blog.example.com/articles/streaming-html-from-a-worker",
		authorName: "Ada Lovelace",
		text: null,
		updatedAt: "2026-11-20T10:00:00.000Z",
		action: routes.cms.webmentions.update.href({ id }),
		...overrides,
	};
}

const PENDING = [
	mention("reply", {
		kind: "reply",
		text: "This is the clearest explanation of streaming I have read, and it finally made me see why the shell has to come first even when the data is fast, because the browser can start on the styles and the fonts while the rest is still on its way.",
	}),
	mention("like"),
	mention("link", {
		kind: "mention",
		source: `https://a-very-long-subdomain.of-some-site.example.com/${UNBROKEN}/${UNBROKEN}`,
		sourceHost: "a-very-long-subdomain.of-some-site.example.com",
		authorName: null,
		text: "Links of the week.",
		target: `https://blog.example.com/tutorials/${UNBROKEN}`,
	}),
];

/** The queue's page as its tab opens it. */
function queue(status: CMSWebmentionsView.Status, items: CMSWebmentionsView.Item[], search = "") {
	return renderPage(CMSWebmentionsView, {
		url: listUrl(LIST, `?status=${status}${search}`),
		status,
		counts: COUNTS,
		items,
	});
}

export default {
	pending: () => queue("pending", PENDING),
	approved: () => queue("approved", [mention("like")]),
	rejected: () => queue("rejected", [mention("like")]),
	allCaughtUp: () => queue("pending", []),
	noneRejected: () => queue("rejected", []),
	noMatch: () => queue("pending", PENDING, "&q=dragon"),
} satisfies Stories;
