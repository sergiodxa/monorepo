/**
 * Story of the band of numbers the home page opens with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE, STORY_T, StoryBand } from "~/app/test/stories";
import Figures from "~/resources/views/home/figures";

export default {
	figures: () => (
		<StoryBand>
			<Figures t={STORY_T} locale={STORY_LOCALE} />
		</StoryBand>
	),
} satisfies Stories;
