/**
 * A topic's page as each kind of listing draws it: posts by title, bookmarks, glossary entries,
 * notes read whole, a mix of kinds, and one with nothing yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { TopicViewModel } from "~/app/http/view-models/topic";

import { FeedViewModel } from "~/app/http/view-models/feed";
import { topicFeeds } from "~/app/http/view-models/topic";
import { renderPage } from "~/app/test/stories";
import { TopicView } from "~/resources/views/topic";

const PAGES: Array<TopicViewModel.Item> = [
	page("Streaming HTML from a Worker", "2026-12-08T09:00:00Z"),
	page(
		"Cache a response at the edge, serve it stale while it refreshes, and purge it the moment its source changes",
		"2026-11-28T09:00:00Z",
	),
	page("The dialog element", "2025-06-01T09:00:00Z"),
];

const BOOKMARKS: Array<TopicViewModel.Item> = [
	{
		type: "bookmark",
		key: "history",
		bookmark: {
			href: "https://example.com/history",
			label: "The history of the hyperlink",
			description: "Where the idea came from, and what was lost on the way to the web.",
			date: "2026-11-20T09:00:00Z",
			preview: false,
			suffixHref: "https://example.com/archive/history",
			suffixLabel: "archived",
			suffixAriaLabel: "Archived copy of The history of the hyperlink",
			suffixTitle: "Archived copy",
		},
	},
	{
		type: "bookmark",
		key: "address",
		bookmark: {
			href: "https://example.com/an/address/that/never/breaks",
			label: "example.com/an/address/that/never/breaks/because-it-has-no-spaces-at-all",
			description: "",
			date: "2026-10-02T09:00:00Z",
			preview: false,
		},
	},
];

const ENTRIES: Array<TopicViewModel.Item> = [
	entry("Backpressure", "How the reader of a stream tells its writer to slow down."),
	entry(
		"CSRF",
		"An attack where another site makes a signed-in browser send a request its owner never asked for, relying on the cookies the browser attaches by itself.",
		"Cross-Site Request Forgery",
	),
	entry("Idempotency", "Doing it twice has the effect of doing it once."),
];

const SHORT: Array<TopicViewModel.Item> = [
	short("note", "1c", {
		content:
			"Forms work before the script arrives. Everything else is an *enhancement*, see [the platform](https://example.com/platform).\n\nA second paragraph with `inline code`.",
	}),
	short("til", "has-reads-a-dialog", {
		title: ":has() can read a dialog's state",
		content: "```css\nhtml:has(dialog:modal) {\n\toverflow: hidden;\n}\n```",
	}),
];

/** An article's row, dated `date`. */
function page(label: string, date: string): TopicViewModel.Item {
	return { type: "page", key: label, href: "/articles/sample", label, date, preview: false };
}

/** A glossary entry's row, with the long name `title` when the term is short for it. */
function entry(term: string, definition: string, title?: string): TopicViewModel.Item {
	let slug = term.toLowerCase();
	return { type: "entry", key: slug, entry: { id: slug, slug, term, title, definition } };
}

/** A note's or a TIL's row, its content read in place. */
function short(
	kind: "note" | "til",
	slug: string,
	post: { title?: string; content: string },
): TopicViewModel.Item {
	return {
		type: "activity",
		key: slug,
		kind,
		kindLabel: kind === "til" ? "TIL" : "Note",
		href: `/${kind}/${slug}`,
		label: post.title ?? "A note",
		description: null,
		date: "2026-12-05T18:20:00Z",
		inline: FeedViewModel.inline(kind, post),
	};
}

/** The page of the topic at `slug`, listing `items`. */
function topic(slug: string, title: string, items: Array<TopicViewModel.Item>, about = "") {
	return renderPage(TopicView, {
		title,
		description: about === "" ? null : FeedViewModel.inline("note", { content: about }).document,
		summary: title,
		path: `/${slug}`,
		feeds: topicFeeds({ slug }),
		subscribeTo: `my ${title.toLowerCase()}`,
		empty: `No ${title.toLowerCase()} yet.`,
		items,
		entries: items.length > 0 && items.every((item) => item.type === "entry"),
	});
}

export default {
	articles: () => topic("articles", "Articles", PAGES),
	bookmarks: () => topic("bookmarks", "Bookmarks", BOOKMARKS),
	glossary: () => topic("glossary", "Glossary", ENTRIES),
	notesAndTils: () => topic("notes", "Notes", SHORT),
	mixedWithDescription: () =>
		topic(
			"authentication",
			"Authentication",
			[...PAGES, ...BOOKMARKS, ...ENTRIES, ...SHORT],
			"Sessions, passkeys and OAuth, from [the first form](https://example.com) to signing in without a password.\n\nStart with the tutorials.",
		),
	empty: () => topic("articles", "Articles", []),
} satisfies Stories;
