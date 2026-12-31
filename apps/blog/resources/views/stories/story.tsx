/**
 * View for a story's page: the cover kept in view with one button to start reading, and
 * beside it the title, the facts, the summary and the chapters grouped by part, the first part
 * open. On a phone it reads as one column, title and links before the button. The page is the
 * same for every reader, so it caches whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import type { StoryPage } from "~/app/services/stories/reading";

import { CommentSection } from "~/resources/components/stories/comment-section";
import { chapterCount, StoryShell } from "~/resources/views/stories/parts";
import { About } from "~/resources/views/stories/story/about";
import { Chapters } from "~/resources/views/stories/story/chapters";
import { Cover } from "~/resources/views/stories/story/cover";
import routes from "~/routes/web";

/** Type contracts for the story page. */
export namespace StoryView {
	/** Everything the page renders. */
	export type Model = StoryPage;
}

/**
 * Creates the story page renderer.
 *
 * @returns A view function that renders from the story page model.
 */
export function StoryView() {
	return ({ model, assets }: { model: StoryView.Model; assets: DocumentAssets }) => {
		let { story } = model;
		let first = model.parts[0]?.chapters[0];
		let kudos = [...model.kudos.values()].reduce((sum, count) => sum + count, 0);
		let summary = story.summary.split(/\n\s*\n/).filter((paragraph) => paragraph.trim() !== "");
		return (
			<StoryShell
				assets={assets}
				title={story.title}
				description={summary[0] ?? `${story.title}, a story in ${chapterCount(model.chapters)}.`}
				feed={{ title: story.title, href: routes.storyFeed.href({ story: story.slug }) }}
			>
				<main class="story-page">
					<Cover story={story} cover={model.cover} first={first} />
					<div>
						<About
							story={story}
							chapters={model.chapters}
							words={model.words}
							kudos={kudos}
							summary={summary}
						/>
						<Chapters story={story} parts={model.parts} kudos={model.kudos} />
						<CommentSection href={routes.storyComments.index.href({ story: story.slug })} />
					</div>
				</main>
			</StoryShell>
		);
	};
}
