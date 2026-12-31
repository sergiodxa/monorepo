/**
 * Stories of the three facts under a feature's first band.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Facts from "~/resources/views/feature/facts";

export default {
	facts: () => (
		<StoryBand>
			<Facts t={STORY_T} slug="freshness" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Facts t={STORY_T_ES} slug="freshness" />
		</StoryBand>
	),
} satisfies Stories;
