/**
 * The home page: before anything is published, with one entry of every kind, and with an entry
 * whose words run long and one readers cannot open yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { Feed } from "~/app/models/feed";

import { FeedViewModel } from "~/app/http/view-models/feed";
import { renderPage } from "~/app/test/stories";
import { FeedView } from "~/resources/views/feed";

/** One entry of every kind the site publishes, newest first. */
const ACTIVITY: Array<Feed.ActivityItem> = [
	{
		kind: "note",
		title: "",
		slug: "1c",
		content:
			"Forms work before the script arrives. Everything else is an *enhancement*, see [the platform](https://example.com/platform).",
		date: "2026-12-10T12:00:00Z",
		preview: false,
	},
	{
		kind: "article",
		title: "Streaming HTML from a Worker",
		slug: "streaming-html-from-a-worker",
		date: "2026-12-08T09:00:00Z",
		preview: false,
	},
	{
		kind: "til",
		title: ":has() can read a dialog's state",
		slug: "has-can-read-a-dialogs-state",
		content:
			"This keeps the page still while a modal is open:\n\n```css\nhtml:has(dialog:modal) {\n\toverflow: hidden;\n}\n```",
		date: "2026-12-05T18:20:00Z",
		preview: false,
	},
	{
		kind: "tutorial",
		title: "Validate a form in Remix v3",
		slug: "validate-a-form-in-remix-v3",
		date: "2026-11-28T09:00:00Z",
		preview: false,
	},
	{
		kind: "bookmark",
		title: "The history of the hyperlink",
		url: "https://example.com/history",
		date: "2026-11-20T09:00:00Z",
		preview: false,
	},
	{
		kind: "release",
		title: "Releases of 2026-W47",
		slug: "2026-w47",
		date: "2026-11-20T08:00:00Z",
		preview: false,
	},
	{
		kind: "glossary",
		title: "Idempotency",
		slug: "idempotency",
		date: "2025-10-02T09:00:00Z",
		preview: false,
	},
];

/** Entries that test the row: words that do not break, and a post dated in the future. */
const UNUSUAL: Array<Feed.ActivityItem> = [
	{
		kind: "article",
		title: "The next article",
		slug: "the-next-article",
		date: "2027-01-15T09:00:00Z",
		preview: true,
	},
	{
		kind: "tutorial",
		title:
			"Cache a response at the edge, serve it stale while it refreshes, and purge it the moment its source changes",
		slug: "cache-a-response-at-the-edge",
		date: "2026-12-01T09:00:00Z",
		preview: false,
	},
	{
		kind: "bookmark",
		title: "example.com/a/very/long/address/that/never/breaks/because-it-has-no-spaces-at-all",
		url: "https://example.com/a/very/long/address/that/never/breaks/because-it-has-no-spaces-at-all",
		date: "2026-11-30T09:00:00Z",
		preview: false,
	},
];

export default {
	everyKind: () => renderPage(FeedView, FeedViewModel.index(ACTIVITY)),
	longAndUnpublished: () => renderPage(FeedView, FeedViewModel.index(UNUSUAL)),
	empty: () => renderPage(FeedView, FeedViewModel.index([])),
} satisfies Stories;
