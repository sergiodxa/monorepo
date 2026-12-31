/**
 * Stories of the three steps a feature is explained in, each feature with its own scenes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Steps from "~/resources/views/feature/steps";

export default {
	freshness: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="freshness" />
		</StoryBand>
	),
	filters: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="filters" />
		</StoryBand>
	),
	articles: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="articles" />
		</StoryBand>
	),
	search: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="search" />
		</StoryBand>
	),
	notifications: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="notifications" />
		</StoryBand>
	),
	organize: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="organize" />
		</StoryBand>
	),
	yourData: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="your-data" />
		</StoryBand>
	),
	agents: () => (
		<StoryBand>
			<Steps t={STORY_T} slug="agents" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Steps t={STORY_T_ES} slug="organize" />
		</StoryBand>
	),
} satisfies Stories;
