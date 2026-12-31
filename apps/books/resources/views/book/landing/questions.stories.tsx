/**
 * The questions: all closed, one open, and an odd number of them, whose columns differ by one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, StoryBand } from "~/app/test/stories";
import Questions from "~/resources/views/book/landing/questions";

export default {
	usual: () => (
		<StoryBand>
			<Questions questions={STORY_COPY.faq} />
		</StoryBand>
	),
	oneOpen: () => (
		<StoryBand>
			<div data-story-press="summary">
				<Questions questions={STORY_COPY.faq} />
			</div>
		</StoryBand>
	),
	oddNumber: () => (
		<StoryBand>
			<Questions questions={STORY_COPY.faq.slice(0, 3)} />
		</StoryBand>
	),
} satisfies Stories;
