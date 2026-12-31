/**
 * The parts of the showcase's gallery: its filters, the chips of each kind of item, and a tile
 * large, small, without a picture and with a long title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SHOWCASE_COUNTS, STORY_SHOWCASE_ITEMS } from "~/app/test/showcase-stories";
import { StoryBlock } from "~/app/test/stories";
import {
	ShowcaseFilters,
	ShowcaseKindChips,
	ShowcaseTile,
} from "~/resources/components/showcase-gallery";

/** The width a tile takes in the gallery's row. */
const TILE = { inlineSize: "24rem", maxInlineSize: "100%" };

export default {
	filters: () => (
		<StoryBlock>
			<ShowcaseFilters current="all" counts={STORY_SHOWCASE_COUNTS} />
		</StoryBlock>
	),
	filtered: () => (
		<StoryBlock>
			<ShowcaseFilters current="landing" counts={STORY_SHOWCASE_COUNTS} />
		</StoryBlock>
	),
	chips: () => (
		<div style={{ display: "grid", gap: "0.5rem" }}>
			{STORY_SHOWCASE_ITEMS.map((item) => (
				<ShowcaseKindChips key={item.slug} item={item} />
			))}
		</div>
	),
	tileLarge: () => (
		<StoryBlock>
			<ShowcaseTile item={STORY_SHOWCASE_ITEMS[0]} size="large" packageCount={62} />
		</StoryBlock>
	),
	tilesSmall: () => (
		<div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem" }}>
			{STORY_SHOWCASE_ITEMS.map((item) => (
				<div key={item.slug} style={TILE}>
					<ShowcaseTile item={item} />
				</div>
			))}
		</div>
	),
} satisfies Stories;
