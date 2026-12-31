/**
 * Story of the band leading to each way of reading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, StoryBand } from "~/app/test/stories";
import UseCases from "~/resources/views/home/use-cases";

export default {
	useCases: () => (
		<StoryBand>
			<UseCases t={STORY_T} />
		</StoryBand>
	),
} satisfies Stories;
