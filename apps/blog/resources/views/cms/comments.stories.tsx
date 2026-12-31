/**
 * The comment moderation queue: every reason a comment is held for, each other queue with its own
 * decisions, an empty queue and a search with no match.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { listUrl, UNBROKEN } from "~/app/test/stories-cms";
import { CMSCommentsView } from "~/resources/views/cms/comments";
import routes from "~/routes/web";

const LIST = routes.cms.comments.index.href();

const COUNTS: CMSCommentsView.Counts = { pending: 5, published: 1204, hidden: 2, spam: 31 };

/** One reader's comment on the second chapter, held for nothing unless `overrides` says so. */
function comment(
	id: string,
	author: string,
	body: string,
	overrides: Partial<CMSCommentsView.Item> = {},
): CMSCommentsView.Item {
	return {
		id,
		author,
		body,
		quote: null,
		where: "The Lighthouse Keepers · Chapter 2",
		href: "/stories/the-lighthouse-keepers/chapter-2",
		reason: null,
		reply: false,
		createdAt: "2026-11-20T10:00:00.000Z",
		action: routes.cms.comments.update.href({ id }),
		deleteAction: routes.cms.comments.destroy.href({ id }),
		...overrides,
	};
}

const PENDING = [
	comment("new", "Ada Lovelace (@ada)", "I did not expect the lamp to answer!", {
		reason: "new-commenter",
		quote:
			"The stairs had not been swept in forty years, and still there was one clean footprint on each step, all of them going up, none of them coming down, and the dust on the rail lay undisturbed.",
	}),
	comment("contact", "Grace Hopper (@grace)", `More theories at https://example.com/${UNBROKEN}`, {
		reason: "contact",
		reply: true,
	}),
	comment("abuse", "Deleted account", "This chapter was **** and so are you.", { reason: "abuse" }),
	comment("unsure", "Alan Turing (@alan)", "Great great great great great. ".repeat(24), {
		reason: "unsure",
	}),
	comment("busy", "Katherine Johnson (@katherine)", "And one more thing!", { reason: "busy" }),
];

/** A queue holding one comment that waits for nothing. */
const ONE = [comment("one", "Ada Lovelace (@ada)", "I did not expect the lamp to answer!")];

/** The queue's page as its tab opens it. */
function queue(status: CMSCommentsView.Status, items: CMSCommentsView.Item[], search = "") {
	return renderPage(CMSCommentsView, {
		url: listUrl(LIST, `?status=${status}${search}`),
		status,
		counts: COUNTS,
		items,
	});
}

export default {
	pending: () => queue("pending", PENDING),
	published: () => queue("published", ONE),
	hidden: () => queue("hidden", ONE),
	spam: () => queue("spam", ONE),
	allCaughtUp: () => queue("pending", []),
	noSpam: () => queue("spam", []),
	noMatch: () => queue("pending", PENDING, "&q=dragon"),
} satisfies Stories;
