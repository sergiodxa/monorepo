/**
 * Stories of the reasons to choose the app over another reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Reasons from "~/resources/views/comparison/reasons";

export default {
	reasons: () => (
		<StoryBand>
			<Reasons t={STORY_T} slug="feedly" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Reasons t={STORY_T_ES} slug="feedly" />
		</StoryBand>
	),
} satisfies Stories;
