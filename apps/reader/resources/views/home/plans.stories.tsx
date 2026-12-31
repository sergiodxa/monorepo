/**
 * Stories of the band comparing the plans.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE, STORY_LOCALE_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Plans from "~/resources/views/home/plans";

export default {
	plans: () => (
		<StoryBand>
			<Plans t={STORY_T} locale={STORY_LOCALE} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Plans t={STORY_T_ES} locale={STORY_LOCALE_ES} />
		</StoryBand>
	),
} satisfies Stories;
