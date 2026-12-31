/**
 * What a story is about: its title, how long it is, its summary, and the ways to follow it or
 * take it along.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Story } from "~/app/models/stories";

import { chapterCount, readingTime } from "~/resources/views/stories/parts";
import { KudosCount } from "~/resources/views/stories/story/kudos-count";
import routes from "~/routes/web";

/** What the story is about: its title, how long it is, its summary, and the ways to follow it. */
export function About(
	handle: Handle<{
		story: Story;
		chapters: number;
		words: number;
		kudos: number;
		summary: ReadonlyArray<string>;
	}>,
) {
	return () => {
		let { chapters, kudos, story, summary, words } = handle.props;
		return (
			<>
				<h1>{story.title}</h1>
				<p class="story-facts">
					{story.status === "complete" ? "Complete" : "Ongoing"} · {chapterCount(chapters)} ·{" "}
					{words.toLocaleString("en")} words · {readingTime(words)}
					{kudos > 0 ? (
						<>
							{" "}
							· <KudosCount count={kudos} />
						</>
					) : null}
				</p>
				{summary.length > 0 ? (
					<div class="story-summary">
						{summary.map((paragraph) => (
							<p>{paragraph}</p>
						))}
					</div>
				) : null}
				<ul class="story-follow" aria-label="Follow and download">
					<li>
						<a href={routes.storyCast.href({ story: story.slug })}>Characters</a>
					</li>
					<li>
						<a href={routes.storyFeed.href({ story: story.slug })}>Follow with RSS</a>
					</li>
					<li>
						<a href={routes.storyEbook.href({ story: story.slug })} download>
							Download EPUB
						</a>
					</li>
				</ul>
			</>
		);
	};
}
