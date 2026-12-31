/**
 * The body of a case study with its figures and its rail, for a product and for one that uses a
 * single package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CASE_STUDY, STORY_SHOWCASE_ITEMS, STORY_USAGE } from "~/app/test/showcase-stories";
import { StoryBlock } from "~/app/test/stories";
import CaseStudyStory from "~/resources/views/showcase/case-study/story";

const [PRODUCT, SOURCE_ONLY = PRODUCT] = STORY_SHOWCASE_ITEMS;

export default {
	usual: () => (
		<StoryBlock>
			<CaseStudyStory {...STORY_CASE_STUDY} item={PRODUCT} usage={STORY_USAGE} />
		</StoryBlock>
	),
	onePackage: () => (
		<StoryBlock>
			<CaseStudyStory
				{...STORY_CASE_STUDY}
				item={SOURCE_ONLY}
				usage={{ packages: ["@sdxc/result"], components: [] }}
			/>
		</StoryBlock>
	),
} satisfies Stories;
