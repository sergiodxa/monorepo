/**
 * Story of the links to the other comparisons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, StoryBand } from "~/app/test/stories";
import Others from "~/resources/views/comparison/others";

export default {
	others: () => (
		<StoryBand>
			<Others t={STORY_T} slug="feedly" />
		</StoryBand>
	),
} satisfies Stories;
