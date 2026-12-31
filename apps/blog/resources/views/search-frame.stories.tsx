/**
 * The search dialog over a page: before anything is typed, with matches and a tab per kind,
 * narrowed to one kind, with no matches, and with a query it cannot run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { SearchViewModel } from "~/app/http/view-models/search";

import { STORY_ASSETS } from "~/app/test/stories";
import { suggestionsModel } from "~/app/test/story-posts";
import { SEARCH_DIALOG_ID } from "~/resources/components/search-trigger";
import { BlogLayout } from "~/resources/layouts/blog";
import { SearchFrameView } from "~/resources/views/search-frame";
import routes from "~/routes/web";

/** What the dialog shows for each query a story opens it with; anything else shows its links. */
const ANSWERS: Record<string, SearchViewModel.Suggestions> = {
	stream: suggestionsModel("stream", 40),
	"stream article": suggestionsModel("stream", 8, "article"),
	zebra: suggestionsModel("zebra", 0),
	'""': { state: "invalid", query: '""', message: "Type at least one word to search for." },
};

/** A page whose search dialog opens holding `query`, by a button that needs no script. */
function Searching(handle: Handle<{ query: string }>) {
	return () => (
		<BlogLayout
			assets={STORY_ASSETS}
			title="A page"
			description="A page under the dialog"
			activePath="/articles"
			searchQuery={handle.props.query}
		>
			<main>
				<h1>A page under the dialog</h1>
				<p>The words of the page stay behind the search while it is open.</p>
				<button commandfor={SEARCH_DIALOG_ID} command="show-modal" data-story-press="">
					Search
				</button>
			</main>
		</BlogLayout>
	);
}

/** Answers the dialog's own frame. */
export const frames = {
	[routes.searchFrame.href()]: (url) =>
		SearchFrameView()({
			model: ANSWERS[url.searchParams.get("q") ?? ""] ?? { state: "blank", query: "" },
		}),
} satisfies StoryFrames;

export default {
	blank: () => <Searching query="" />,
	matches: () => <Searching query="stream" />,
	oneKind: () => <Searching query="stream article" />,
	noMatches: () => <Searching query="zebra" />,
	invalid: () => <Searching query='""' />,
} satisfies Stories;
