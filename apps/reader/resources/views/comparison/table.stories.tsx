/**
 * Stories of the table setting the app beside each other reader, line by line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import ComparisonTable from "~/resources/views/comparison/table";

export default {
	feedly: () => (
		<StoryBand>
			<ComparisonTable t={STORY_T} slug="feedly" />
		</StoryBand>
	),
	inoreader: () => (
		<StoryBand>
			<ComparisonTable t={STORY_T} slug="inoreader" />
		</StoryBand>
	),
	feedbin: () => (
		<StoryBand>
			<ComparisonTable t={STORY_T} slug="feedbin" />
		</StoryBand>
	),
	newsblur: () => (
		<StoryBand>
			<ComparisonTable t={STORY_T} slug="newsblur" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<ComparisonTable t={STORY_T_ES} slug="feedly" />
		</StoryBand>
	),
} satisfies Stories;
