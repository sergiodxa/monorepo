/**
 * Stories of the plans set side by side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE, STORY_LOCALE_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import PlansTable from "~/resources/components/marketing/plans-table";

export default {
	plans: () => (
		<StoryBand padded>
			<PlansTable t={STORY_T} locale={STORY_LOCALE} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand padded spanish>
			<PlansTable t={STORY_T_ES} locale={STORY_LOCALE_ES} />
		</StoryBand>
	),
} satisfies Stories;
