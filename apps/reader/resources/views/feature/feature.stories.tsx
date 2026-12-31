/**
 * Stories of a feature's page whole: for a visitor, for a reader signed in, and in Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryLanding } from "~/app/test/stories";
import { featureFaqs } from "~/app/test/story-landing";
import FeaturePage from "~/resources/views/feature/feature";

export default {
	feature: () => (
		<StoryLanding>
			<FeaturePage
				t={STORY_T}
				intl={STORY_INTL}
				slug="freshness"
				isSignedIn={false}
				faqs={featureFaqs(STORY_T, "freshness")}
			/>
		</StoryLanding>
	),
	signedIn: () => (
		<StoryLanding isSignedIn>
			<FeaturePage
				t={STORY_T}
				intl={STORY_INTL}
				slug="agents"
				isSignedIn
				faqs={featureFaqs(STORY_T, "agents")}
			/>
		</StoryLanding>
	),
	inSpanish: () => (
		<StoryLanding spanish>
			<FeaturePage
				t={STORY_T_ES}
				intl={STORY_INTL_ES}
				slug="your-data"
				isSignedIn={false}
				faqs={featureFaqs(STORY_T_ES, "your-data")}
			/>
		</StoryLanding>
	),
} satisfies Stories;
