/**
 * The pager under the search results on its first, a middle and its last page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { SearchResults } from "~/app/services/search-results";

import { StoryBlock, storySearchPage } from "~/app/test/stories";
import { ResultsPager } from "~/resources/components/results-pager";

/** The pager of one page of the sample corpus, which runs over several. */
function pagerOf(page: number): SearchResults.Pager {
	let model = storySearchPage("recipe", page, 3);
	if (model.state !== "results" || model.pager === null) throw new Error("The sample fits a page");
	return model.pager;
}

export default {
	first: () => (
		<StoryBlock>
			<ResultsPager label="Search result pages" pager={pagerOf(1)} />
		</StoryBlock>
	),
	middle: () => (
		<StoryBlock>
			<ResultsPager label="Search result pages" pager={pagerOf(4)} />
		</StoryBlock>
	),
	last: () => (
		<StoryBlock>
			<ResultsPager label="Search result pages" pager={pagerOf(8)} />
		</StoryBlock>
	),
} satisfies Stories;
