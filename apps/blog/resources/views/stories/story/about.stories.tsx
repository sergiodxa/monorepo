/**
 * Stories of what a story's page says about it: with kudos and a summary, finished with a single
 * chapter, and one with no summary.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { STORY } from "~/app/test/story-fiction";
import { StoryShell } from "~/resources/views/stories/parts";
import { About } from "~/resources/views/stories/story/about";

/** The words in the page's second column. */
function onPage(about: RemixNode): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title={STORY.title} description={STORY.title}>
			<main class="story-page">
				<div>{about}</div>
			</main>
		</StoryShell>
	);
}

export default {
	usual: () =>
		onPage(
			<About
				story={STORY}
				chapters={6}
				words={24_240}
				kudos={1205}
				summary={STORY.summary.split("\n\n")}
			/>,
		),
	oneChapter: () =>
		onPage(
			<About
				story={{ ...STORY, status: "complete" }}
				chapters={1}
				words={3100}
				kudos={0}
				summary={["A single night, told in order."]}
			/>,
		),
	noSummary: () =>
		onPage(<About story={STORY} chapters={6} words={24_240} kudos={0} summary={[]} />),
} satisfies Stories;
