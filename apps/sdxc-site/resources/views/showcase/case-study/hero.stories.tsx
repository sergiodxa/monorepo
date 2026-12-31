/**
 * A case study's hero for a product, for one with no address to open, and for a demo.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SHOWCASE_ITEMS } from "~/app/test/showcase-stories";
import { StoryBlock } from "~/app/test/stories";
import CaseStudyHero from "~/resources/views/showcase/case-study/hero";

const [PRODUCT, SOURCE_ONLY = PRODUCT, DEMO = PRODUCT] = STORY_SHOWCASE_ITEMS;

export default {
	product: () => (
		<StoryBlock>
			<CaseStudyHero item={PRODUCT} />
		</StoryBlock>
	),
	sourceOnly: () => (
		<StoryBlock>
			<CaseStudyHero item={SOURCE_ONLY} />
		</StoryBlock>
	),
	demo: () => (
		<StoryBlock>
			<CaseStudyHero item={DEMO} />
		</StoryBlock>
	),
} satisfies Stories;
