/**
 * Stories of the band explaining how often a feed is checked, with its diagram.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Freshness from "~/resources/views/home/freshness";

export default {
	freshness: () => (
		<StoryBand>
			<Freshness t={STORY_T} intl={STORY_INTL} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Freshness t={STORY_T_ES} intl={STORY_INTL_ES} />
		</StoryBand>
	),
} satisfies Stories;
