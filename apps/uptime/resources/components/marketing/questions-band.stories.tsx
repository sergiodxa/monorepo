/**
 * Stories for a landing's questions: two columns, an odd count, a single question and the tinted
 * ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE } from "~/app/test/stories";
import { BandPage, STORY_T } from "~/app/test/stories-public";
import QuestionsBand from "~/resources/components/marketing/questions-band";
import { homeFaqs, pricingCopyValues } from "~/resources/views/marketing/home";

const HEADING = {
	badge: STORY_T("landing.faq.badge"),
	title: STORY_T("landing.faq.title"),
	description: STORY_T("landing.faq.description"),
};

/** The home page's own first questions, the longest a visitor reads. */
const QUESTIONS = homeFaqs(STORY_T, pricingCopyValues(STORY_LOCALE)).slice(0, 6);

export default {
	"Two columns": () => (
		<BandPage>
			<QuestionsBand {...HEADING} items={QUESTIONS} />
		</BandPage>
	),
	"Tinted, odd count": () => (
		<BandPage>
			<QuestionsBand {...HEADING} items={QUESTIONS.slice(0, 3)} tone="tinted" />
		</BandPage>
	),
	"One question": () => (
		<BandPage>
			<QuestionsBand {...HEADING} items={QUESTIONS.slice(0, 1)} />
		</BandPage>
	),
	"Open answer": () => (
		<BandPage>
			<div data-story-press="summary">
				<QuestionsBand {...HEADING} items={QUESTIONS} />
			</div>
		</BandPage>
	),
} satisfies Stories;
