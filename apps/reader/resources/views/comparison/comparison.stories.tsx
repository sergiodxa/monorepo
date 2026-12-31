/**
 * Stories of a comparison page whole, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryLanding } from "~/app/test/stories";
import { comparisonFaqs } from "~/app/test/story-landing";
import ComparisonPage from "~/resources/views/comparison/comparison";

export default {
	comparison: () => (
		<StoryLanding>
			<ComparisonPage
				t={STORY_T}
				intl={STORY_INTL}
				slug="feedly"
				isSignedIn={false}
				faqs={comparisonFaqs(STORY_T, "feedly")}
			/>
		</StoryLanding>
	),
	inSpanish: () => (
		<StoryLanding spanish>
			<ComparisonPage
				t={STORY_T_ES}
				intl={STORY_INTL_ES}
				slug="newsblur"
				isSignedIn={false}
				faqs={comparisonFaqs(STORY_T_ES, "newsblur")}
			/>
		</StoryLanding>
	),
} satisfies Stories;
