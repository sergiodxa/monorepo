/**
 * The quiet search field alone, in its row with the icon, and holding a long text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import { QuietSearchInput, QuietSearchRow } from "~/resources/components/quiet-search-input";

export default {
	empty: () => (
		<StoryBlock>
			<QuietSearchRow>
				<QuietSearchInput type="search" aria-label="Search" placeholder="Search the docs" />
			</QuietSearchRow>
		</StoryBlock>
	),
	filled: () => (
		<StoryBlock>
			<QuietSearchRow>
				<QuietSearchInput
					type="search"
					aria-label="Search"
					defaultValue='"session cookie" OR "signed token" -legacy kind:guide'
				/>
			</QuietSearchRow>
		</StoryBlock>
	),
	alone: () => (
		<StoryBlock>
			<QuietSearchInput type="search" aria-label="Search" placeholder="Search the docs" />
		</StoryBlock>
	),
} satisfies Stories;
