/**
 * Stories for a comparison's questions, closed and with an answer open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonQuestions from "~/resources/views/marketing/comparison/questions";

export default {
	closed: () => (
		<BandPage>
			<ComparisonQuestions faqs={comparisons.uptimerobot!.faqs} t={STORY_T} />
		</BandPage>
	),
	openAnswer: () => (
		<BandPage>
			<div data-story-press="summary">
				<ComparisonQuestions faqs={comparisons.uptimerobot!.faqs} t={STORY_T} />
			</div>
		</BandPage>
	),
} satisfies Stories;
