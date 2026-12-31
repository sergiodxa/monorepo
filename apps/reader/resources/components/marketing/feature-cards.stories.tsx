/**
 * Stories of the cards leading to features: all of them, a few, and one alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import { FEATURE_SLUGS } from "~/config/marketing";
import FeatureCards from "~/resources/components/marketing/feature-cards";

export default {
	all: () => (
		<StoryBand padded>
			<FeatureCards t={STORY_T} slugs={FEATURE_SLUGS} />
		</StoryBand>
	),
	three: () => (
		<StoryBand padded>
			<FeatureCards t={STORY_T} slugs={["search", "organize", "agents"]} />
		</StoryBand>
	),
	one: () => (
		<StoryBand padded>
			<FeatureCards t={STORY_T} slugs={["filters"]} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand padded spanish>
			<FeatureCards t={STORY_T_ES} slugs={FEATURE_SLUGS} />
		</StoryBand>
	),
} satisfies Stories;
