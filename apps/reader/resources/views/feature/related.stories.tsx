/**
 * Story of the cards at the end of a feature's page, which lead to the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, StoryBand } from "~/app/test/stories";
import Related from "~/resources/views/feature/related";

export default {
	related: () => (
		<StoryBand>
			<Related t={STORY_T} slug="search" />
		</StoryBand>
	),
} satisfies Stories;
