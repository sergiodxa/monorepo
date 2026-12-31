/**
 * Story of the band saying what is kept about a reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, StoryBand } from "~/app/test/stories";
import Privacy from "~/resources/views/home/privacy";

export default {
	privacy: () => (
		<StoryBand>
			<Privacy t={STORY_T} />
		</StoryBand>
	),
} satisfies Stories;
