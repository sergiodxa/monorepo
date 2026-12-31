/**
 * The parts of the search dialog and page on their own: results of every kind, the tabs, the quick
 * links, the key hints and the button that opens it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock, storySuggestions } from "~/app/test/stories";
import { SearchKeyHints } from "~/resources/components/search-key-hints";
import { SearchQuickLinks } from "~/resources/components/search-quick-links";
import { SearchKindIcon, SearchResult } from "~/resources/components/search-result";
import { SearchTabs } from "~/resources/components/search-tabs";
import { SearchTrigger } from "~/resources/components/search-trigger";

/** What a search that matches every kind of page answers. */
const FOUND = storySuggestions("cookie");
if (FOUND.state !== "results") throw new Error("The sample corpus has no match");

export default {
	results: () => (
		<StoryBlock>
			<ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
				{FOUND.items.map((item, index) => (
					<SearchResult key={item.href} item={item} selected={index === 0} />
				))}
			</ol>
		</StoryBlock>
	),
	tabs: () => (
		<StoryBlock>
			<SearchTabs tabs={FOUND.tabs} />
		</StoryBlock>
	),
	kindIcons: () => (
		<div style={{ display: "flex", gap: "1rem" }}>
			<SearchKindIcon kind="guide" label="Guide" />
			<SearchKindIcon kind="api" label="API" />
			<SearchKindIcon kind="u" label="Utility" />
			<SearchKindIcon kind="ui" label="Component" />
		</div>
	),
	quickLinks: () => (
		<StoryBlock>
			<SearchQuickLinks />
		</StoryBlock>
	),
	keyHints: () => <SearchKeyHints />,
	triggerOnApple: () => <SearchTrigger appleKeyboard />,
	triggerElsewhere: () => <SearchTrigger appleKeyboard={false} />,
} satisfies Stories;
