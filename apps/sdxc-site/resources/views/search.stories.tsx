/**
 * The search page before a search, with results of every kind, on a page past the first, with
 * nothing found and with a query it refuses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { SearchResults } from "~/app/services/search-results";

import { STORY_ASSETS, STORY_SEARCH_FRAMES, storySearchPage } from "~/app/test/stories";
import { SearchView } from "~/resources/views/search";

/** The page around one state of the search. */
function Page(handle: Handle<{ model: SearchResults.Model }>) {
	return () => (
		<SearchView
			assets={STORY_ASSETS}
			canonical="https://example.com/search"
			model={handle.props.model}
		/>
	);
}

export const frames = STORY_SEARCH_FRAMES;

export default {
	blank: () => <Page model={storySearchPage("")} />,
	results: () => <Page model={storySearchPage("cookie")} />,
	secondPage: () => <Page model={storySearchPage("cookie", 2, 3)} />,
	nothingFound: () => <Page model={storySearchPage("submarine")} />,
	refused: () => <Page model={storySearchPage('"')} />,
} satisfies Stories;
