/**
 * The bookmarks in the CMS: the list with every result a check can come to, its review queue, the
 * form in each state, and what a check found on a bookmark's page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { listUrl, LONG_TITLE, UNBROKEN } from "~/app/test/stories-cms";
import { CMSBookmarksActionView, CMSBookmarksIndexView } from "~/resources/views/cms/bookmarks";
import routes from "~/routes/web";

const LIST = routes.cms.bookmarks.index.href();

/** A bookmark's row, never checked unless `overrides` says so. */
function bookmark(
	id: string,
	title: string,
	overrides: Partial<CMSBookmarksIndexView.Item> = {},
): CMSBookmarksIndexView.Item {
	return {
		id,
		title,
		url: `https://example.com/${id}`,
		href: routes.cms.bookmarks.edit.href({ id }),
		deleteAction: routes.cms.bookmarks.destroy.href({ id }),
		savedAt: "2026-10-01T00:00:00.000Z",
		status: null,
		httpStatus: null,
		finalUrl: null,
		...overrides,
	};
}

const ITEMS = [
	bookmark("moved", "A page that moved", {
		status: "moved",
		httpStatus: 301,
		finalUrl: `https://elsewhere.example.com/${UNBROKEN}/${UNBROKEN}`,
		flag: "moved",
	}),
	bookmark("gone", "A page that is gone", { status: "gone", httpStatus: 404, flag: "gone" }),
	bookmark("fine", "A page that answers", { status: "ok", httpStatus: 200 }),
	bookmark("long", LONG_TITLE, {
		url: `https://example.com/${UNBROKEN}/${UNBROKEN}`,
		status: "ok",
		httpStatus: 200,
	}),
	bookmark("kept", "A page kept after it moved", { status: "moved", httpStatus: 308 }),
	bookmark("blocked", "A site that refuses the check", { status: "blocked", httpStatus: 403 }),
	bookmark("flaky", "A site that did not answer", { status: "flaky" }),
	bookmark("new", "Saved a minute ago"),
];

/** The edit page of a saved bookmark. */
const EDIT: CMSBookmarksActionView.Props = {
	title: "Streaming HTML, explained",
	description: "Saved on Oct 1, 2026.",
	mode: "edit",
	action: routes.cms.bookmarks.update.href({ id: "streaming" }),
	submitLabel: "Save bookmark",
	deleteAction: routes.cms.bookmarks.destroy.href({ id: "streaming" }),
	values: {
		title: "Streaming HTML, explained",
		url: "https://example.com/streaming",
		description: "Why the first byte matters more than the last one.",
	},
};

export default {
	list: () => renderPage(CMSBookmarksIndexView, { url: listUrl(LIST), items: ITEMS }),
	needsReview: () =>
		renderPage(CMSBookmarksIndexView, { url: listUrl(LIST, "?status=review"), items: ITEMS }),
	nothingToReview: () =>
		renderPage(CMSBookmarksIndexView, {
			url: listUrl(LIST, "?status=review"),
			items: ITEMS.filter((item) => item.flag === undefined),
		}),
	firstRun: () => renderPage(CMSBookmarksIndexView, { url: listUrl(LIST), items: [] }),
	newBookmark: () =>
		renderPage(CMSBookmarksActionView, {
			title: "New bookmark",
			description: "Paste a URL to keep the page it points to.",
			mode: "new",
			action: LIST,
			submitLabel: "Create bookmark",
			values: { title: "", url: "", description: "" },
		}),
	pageAnswered: () =>
		renderPage(CMSBookmarksActionView, {
			...EDIT,
			check: {
				status: "ok",
				httpStatus: 200,
				checkedOn: "Dec 7, 2026",
				finalUrl: null,
				open: false,
			},
		}),
	pageMoved: () =>
		renderPage(CMSBookmarksActionView, {
			...EDIT,
			check: {
				status: "moved",
				httpStatus: 301,
				checkedOn: "Dec 7, 2026",
				finalUrl: `https://elsewhere.example.com/${UNBROKEN}/${UNBROKEN}`,
				open: true,
				useFinalHref: `${routes.cms.bookmarks.edit.href({ id: "streaming" })}?url=moved`,
			},
		}),
	pageGone: () =>
		renderPage(CMSBookmarksActionView, {
			...EDIT,
			check: {
				status: "gone",
				httpStatus: 410,
				checkedOn: "Dec 7, 2026",
				finalUrl: null,
				open: true,
			},
		}),
	alreadySaved: () =>
		renderPage(CMSBookmarksActionView, {
			...EDIT,
			notice: "Already bookmarked on Oct 1, 2026.",
		}),
	addressTaken: () =>
		renderPage(CMSBookmarksActionView, {
			...EDIT,
			title: LONG_TITLE,
			description: "Another bookmark already holds this URL.",
			conflict: {
				label: "The original page",
				href: routes.cms.bookmarks.edit.href({ id: "original" }),
			},
		}),
} satisfies Stories;
