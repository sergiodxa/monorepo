/**
 * The search page in each state: an empty box, a query it cannot run, no matches, one page of
 * them, a page among many, and what its author sees beside the results.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { searchModel } from "~/app/test/story-posts";
import { SearchView } from "~/resources/views/search";

export default {
	blank: () => renderPage(SearchView, { state: "blank", query: "" }),
	invalid: () =>
		renderPage(SearchView, {
			state: "invalid",
			query: '""',
			message: "Type at least one word to search for.",
		}),
	noMatches: () => renderPage(SearchView, searchModel("zebra", 0)),
	onePage: () => renderPage(SearchView, searchModel("stream", 5)),
	manyPages: () => renderPage(SearchView, searchModel("stream", 240, 24)),
	saveAsTopic: () =>
		renderPage(
			SearchView,
			searchModel("stream", 5, 1, { type: "save", href: "/cms/topics/new?query=stream" }),
		),
	savedTopic: () =>
		renderPage(
			SearchView,
			searchModel("stream", 5, 1, { type: "saved", title: "Streams", href: "/topics/streams" }),
		),
} satisfies Stories;
