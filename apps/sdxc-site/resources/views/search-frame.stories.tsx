/**
 * What the search dialog holds: nothing typed yet, results of every kind, one kind of them, more
 * than it lists, nothing found and a query it refuses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock, storySuggestions } from "~/app/test/stories";
import { SearchFrameView } from "~/resources/views/search-frame";

export default {
	blank: () => (
		<StoryBlock>
			<SearchFrameView model={storySuggestions("")} />
		</StoryBlock>
	),
	everyKind: () => (
		<StoryBlock>
			<SearchFrameView model={storySuggestions("cookie")} />
		</StoryBlock>
	),
	oneKind: () => (
		<StoryBlock>
			<SearchFrameView model={storySuggestions("cookie", "guide")} />
		</StoryBlock>
	),
	moreThanListed: () => (
		<StoryBlock>
			<SearchFrameView model={storySuggestions("recipe")} />
		</StoryBlock>
	),
	nothingFound: () => (
		<StoryBlock>
			<SearchFrameView model={storySuggestions("submarine")} />
		</StoryBlock>
	),
	refused: () => (
		<StoryBlock>
			<SearchFrameView model={storySuggestions('"')} />
		</StoryBlock>
	),
} satisfies Stories;
