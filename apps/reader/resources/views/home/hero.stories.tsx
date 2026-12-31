/**
 * Stories of the first band of the home page: what the app is, over the app itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Hero from "~/resources/views/home/hero";

export default {
	hero: () => (
		<StoryBand>
			<Hero t={STORY_T} intl={STORY_INTL} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Hero t={STORY_T_ES} intl={STORY_INTL_ES} />
		</StoryBand>
	),
} satisfies Stories;
