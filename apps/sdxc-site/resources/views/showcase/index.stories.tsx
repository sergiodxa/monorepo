/**
 * The showcase whole, narrowed to one kind of demo, and each of its bands by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SHOWCASE_COUNTS, STORY_SHOWCASE_ITEMS } from "~/app/test/showcase-stories";
import { STORY_SEARCH_FRAMES, StoryPage } from "~/app/test/stories";
import SiteHeader from "~/resources/components/site-header";
import ShowcaseView from "~/resources/views/showcase/index";
import routes from "~/routes/web";

const PRODUCTION = STORY_SHOWCASE_ITEMS.filter((item) => item.kind === "production");

const DEMOS = STORY_SHOWCASE_ITEMS.filter((item) => item.kind === "demo");

const PACKAGE_COUNTS = new Map([
	["uptime", 41],
	["source-only", 1],
]);

export const frames = STORY_SEARCH_FRAMES;

export default {
	everything: () => (
		<StoryPage>
			<SiteHeader activePath={routes.showcase.index.href()} />
			<ShowcaseView
				filter="all"
				counts={STORY_SHOWCASE_COUNTS}
				production={PRODUCTION}
				packageCounts={PACKAGE_COUNTS}
				demos={DEMOS}
			/>
		</StoryPage>
	),
	oneKind: () => (
		<StoryPage>
			<SiteHeader activePath={routes.showcase.index.href()} />
			<ShowcaseView
				filter="landing"
				counts={STORY_SHOWCASE_COUNTS}
				production={PRODUCTION}
				packageCounts={PACKAGE_COUNTS}
				demos={DEMOS.slice(0, 1)}
			/>
		</StoryPage>
	),
} satisfies Stories;
