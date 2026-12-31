/**
 * Stories of how a reader moves their feeds over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Switching from "~/resources/views/comparison/switching";

export default {
	switching: () => (
		<StoryBand>
			<Switching t={STORY_T} slug="feedbin" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Switching t={STORY_T_ES} slug="feedbin" />
		</StoryBand>
	),
} satisfies Stories;
