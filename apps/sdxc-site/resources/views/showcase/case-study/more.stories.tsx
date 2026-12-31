/**
 * The band a case study closes with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import CaseStudyMore from "~/resources/views/showcase/case-study/more";

export default {
	usual: () => (
		<StoryBlock>
			<CaseStudyMore />
		</StoryBlock>
	),
} satisfies Stories;
