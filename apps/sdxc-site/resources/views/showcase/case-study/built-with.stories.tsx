/**
 * What an item is built with, as packages and components and as packages alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_USAGE } from "~/app/test/showcase-stories";
import { StoryBlock } from "~/app/test/stories";
import CaseStudyBuiltWith from "~/resources/views/showcase/case-study/built-with";

export default {
	usual: () => (
		<StoryBlock>
			<CaseStudyBuiltWith usage={STORY_USAGE} />
		</StoryBlock>
	),
	onePackage: () => (
		<StoryBlock>
			<CaseStudyBuiltWith usage={{ packages: ["@sdxc/result"], components: [] }} />
		</StoryBlock>
	),
} satisfies Stories;
