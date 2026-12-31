/**
 * Stories of the cards that lead to each feature's page, each with its own scene.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import { HOME_FEATURE_SLUGS } from "~/config/marketing";
import Features from "~/resources/views/home/features";

export default {
	features: () => (
		<StoryBand>
			<Features t={STORY_T} features={HOME_FEATURE_SLUGS} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Features t={STORY_T_ES} features={HOME_FEATURE_SLUGS} />
		</StoryBand>
	),
} satisfies Stories;
