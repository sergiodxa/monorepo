/**
 * Stories for the questions list, closed and with an answer open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import FaqAccordion from "~/resources/components/marketing/faq-accordion";

const ITEMS = (["first", "second", "third"] as const).map((key) => ({
	question: STORY_T(`landing.faq.list.${key}.q`),
	answer: STORY_T(`landing.faq.list.${key}.a`),
}));

export default {
	Closed: () => (
		<PublicPart>
			<FaqAccordion items={ITEMS} />
		</PublicPart>
	),
	"Open answer": () => (
		<PublicPart>
			{" "}
			<div data-story-press="summary">
				<FaqAccordion items={ITEMS} />
			</div>
		</PublicPart>
	),
} satisfies Stories;
