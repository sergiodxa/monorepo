/**
 * Stories of the home page whole, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import {
	STORY_INTL,
	STORY_INTL_ES,
	STORY_LOCALE,
	STORY_LOCALE_ES,
	STORY_T,
	STORY_T_ES,
	StoryLanding,
} from "~/app/test/stories";
import { homeFaqs } from "~/app/test/story-landing";
import Home from "~/resources/views/home/home";

export default {
	home: () => (
		<StoryLanding>
			<Home t={STORY_T} intl={STORY_INTL} locale={STORY_LOCALE} faqs={homeFaqs(STORY_T)} />
		</StoryLanding>
	),
	inSpanish: () => (
		<StoryLanding spanish>
			<Home
				t={STORY_T_ES}
				intl={STORY_INTL_ES}
				locale={STORY_LOCALE_ES}
				faqs={homeFaqs(STORY_T_ES)}
			/>
		</StoryLanding>
	),
} satisfies Stories;
