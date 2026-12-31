/**
 * The showcase's band of real products, with a pair of them and with one alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SHOWCASE_ITEMS } from "~/app/test/showcase-stories";
import { StoryBlock } from "~/app/test/stories";
import ShowcaseProduction from "~/resources/views/showcase/index/production";

const COUNTS = new Map([
	["uptime", 41],
	["source-only", 1],
]);

export default {
	pair: () => (
		<StoryBlock>
			<ShowcaseProduction items={STORY_SHOWCASE_ITEMS.slice(0, 2)} packageCounts={COUNTS} />
		</StoryBlock>
	),
	one: () => (
		<StoryBlock>
			<ShowcaseProduction items={STORY_SHOWCASE_ITEMS.slice(0, 1)} packageCounts={COUNTS} />
		</StoryBlock>
	),
} satisfies Stories;
