/**
 * A case study whole, for a product with everything to show, and for one whose source is all there
 * is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CASE_STUDY, STORY_SHOWCASE_ITEMS, STORY_USAGE } from "~/app/test/showcase-stories";
import { STORY_SEARCH_FRAMES, StoryPage } from "~/app/test/stories";
import SiteHeader from "~/resources/components/site-header";
import CaseStudyView from "~/resources/views/showcase/case-study";
import routes from "~/routes/web";

const [UPTIME, SOURCE_ONLY = UPTIME] = STORY_SHOWCASE_ITEMS;

export const frames = STORY_SEARCH_FRAMES;

export default {
	inProduction: () => (
		<StoryPage>
			<SiteHeader activePath={routes.showcase.index.href()} />
			<CaseStudyView {...STORY_CASE_STUDY} item={UPTIME} usage={STORY_USAGE} />
		</StoryPage>
	),
	sourceOnly: () => (
		<StoryPage>
			<SiteHeader activePath={routes.showcase.index.href()} />
			<CaseStudyView
				{...STORY_CASE_STUDY}
				item={SOURCE_ONLY}
				usage={{ packages: [], components: [] }}
			/>
		</StoryPage>
	),
} satisfies Stories;
