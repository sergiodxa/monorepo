/**
 * Stories of where the other reader does better, said plainly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import Wins from "~/resources/views/comparison/wins";

export default {
	wins: () => (
		<StoryBand>
			<Wins t={STORY_T} slug="newsblur" />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<Wins t={STORY_T_ES} slug="newsblur" />
		</StoryBand>
	),
} satisfies Stories;
