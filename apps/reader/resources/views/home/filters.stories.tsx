/**
 * Stories of the band showing what a filter reads like.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Filters from "~/resources/views/home/filters";

export default {
	filters: () => (
		<StoryBand>
			<Filters t={STORY_T} intl={STORY_INTL} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Filters t={STORY_T_ES} intl={STORY_INTL_ES} />
		</StoryBand>
	),
} satisfies Stories;
