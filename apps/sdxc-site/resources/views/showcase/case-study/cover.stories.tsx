/**
 * The picture a case study opens with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_PICTURE, StoryBlock } from "~/app/test/stories";
import CaseStudyCover from "~/resources/views/showcase/case-study/cover";

export default {
	desktop: () => (
		<StoryBlock>
			<CaseStudyCover
				cover={{
					src: STORY_PICTURE,
					alt: "The list of checks",
					width: 1280,
					height: 800,
					viewport: "desktop",
				}}
			/>
		</StoryBlock>
	),
} satisfies Stories;
