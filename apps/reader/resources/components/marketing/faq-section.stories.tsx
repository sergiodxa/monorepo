/**
 * Stories of the questions a public page answers: closed, with one open, and with a sentence
 * under the title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Trans } from "@sdxc/i18n/ui";

import { STORY_INTL_ES, STORY_T, STORY_T_ES, StoryBand, StoryPress } from "~/app/test/stories";
import { homeFaqs } from "~/app/test/story-landing";
import FaqSection from "~/resources/components/marketing/faq-section";
import routes from "~/routes/web";

export default {
	closed: () => (
		<StoryBand>
			<FaqSection
				t={STORY_T}
				title={STORY_T("landing.faq.title")}
				name="story-faq"
				items={homeFaqs(STORY_T)}
			/>
		</StoryBand>
	),
	open: () => (
		<StoryBand>
			<StoryPress selector="summary">
				<FaqSection
					t={STORY_T}
					title={STORY_T("landing.faq.title")}
					name="story-faq"
					items={homeFaqs(STORY_T)}
				/>
			</StoryPress>
		</StoryBand>
	),
	withMoreToRead: () => (
		<StoryBand spanish>
			<FaqSection
				t={STORY_T_ES}
				title={STORY_T_ES("landing.faq.title")}
				name="story-faq"
				items={homeFaqs(STORY_T_ES)}
			>
				<Trans
					intl={STORY_INTL_ES}
					i18nKey="landing.faq.more"
					components={{ link: <a href={routes.docs.index.href()}>{""}</a> }}
				/>
			</FaqSection>
		</StoryBand>
	),
} satisfies Stories;
