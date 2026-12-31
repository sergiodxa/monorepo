/**
 * Stories of the page for one way of reading whole, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryLanding } from "~/app/test/stories";
import { useCaseFaqs } from "~/app/test/story-landing";
import UseCasePage from "~/resources/views/use-case/use-case";

export default {
	useCase: () => (
		<StoryLanding>
			<UseCasePage
				t={STORY_T}
				intl={STORY_INTL}
				slug="news"
				isSignedIn={false}
				faqs={useCaseFaqs(STORY_T, "news")}
			/>
		</StoryLanding>
	),
	inSpanish: () => (
		<StoryLanding spanish>
			<UseCasePage
				t={STORY_T_ES}
				intl={STORY_INTL_ES}
				slug="developers"
				isSignedIn={false}
				faqs={useCaseFaqs(STORY_T_ES, "developers")}
			/>
		</StoryLanding>
	),
} satisfies Stories;
