/**
 * Stories of the diagram of how one check reaches every reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import RefreshDiagram from "~/resources/components/marketing/refresh-diagram";

export default {
	diagram: () => (
		<StoryBand padded>
			<RefreshDiagram t={STORY_T} />
		</StoryBand>
	),
	inSpanish: () => (
		<StoryBand padded spanish>
			<RefreshDiagram t={STORY_T_ES} />
		</StoryBand>
	),
} satisfies Stories;
