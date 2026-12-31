/**
 * View for `/stories`: every published story with its cover, its opening line and how far it
 * has come, newest first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import type { Story } from "~/app/models/stories";
import type { StoryImage } from "~/app/models/story-images";

import { chapterCount, readingTime, StoryCover, StoryShell } from "~/resources/views/stories/parts";
import routes from "~/routes/web";

/** Type contracts for the story index. */
export namespace StoriesView {
	/** One story as the index lists it. */
	export interface Entry {
		story: Story;
		cover: StoryImage | null;
		chapters: number;
		words: number;
	}

	/** Everything the index renders. */
	export interface Model {
		entries: Array<Entry>;
	}
}

/**
 * Creates the story index renderer.
 *
 * @returns A view function that renders from the index model.
 */
export function StoriesView() {
	return ({ model, assets }: { model: StoriesView.Model; assets: DocumentAssets }) => (
		<StoryShell
			assets={assets}
			title="Stories"
			description="Fiction, published a chapter at a time."
		>
			<main class="story-index">
				<h1>Stories</h1>
				{model.entries.length === 0 ? <p>No stories yet.</p> : null}
				<ul>
					{model.entries.map((entry) => (
						<li key={entry.story.id}>
							<a
								href={routes.story.href({ story: entry.story.slug })}
								tabIndex={-1}
								aria-hidden="true"
							>
								<StoryCover story={entry.story} cover={entry.cover} />
							</a>
							<div>
								<h2>
									<a href={routes.story.href({ story: entry.story.slug })}>{entry.story.title}</a>
								</h2>
								<p class="story-facts">
									{entry.story.status === "complete" ? "Complete" : "Ongoing"} ·{" "}
									{chapterCount(entry.chapters)} · {entry.words.toLocaleString("en")} words ·{" "}
									{readingTime(entry.words)}
								</p>
								{entry.story.summary ? <p>{entry.story.summary.split("\n\n")[0]}</p> : null}
							</div>
						</li>
					))}
				</ul>
			</main>
		</StoryShell>
	);
}
