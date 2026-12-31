/**
 * A story's table of contents: its chapters under each part, with how long each takes to read and
 * the kudos it received.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Story } from "~/app/models/stories";
import type { StoryPage } from "~/app/services/stories/reading";

import { chapterCount, chapterHref, readingTime } from "~/resources/views/stories/parts";
import { KudosCount } from "~/resources/views/stories/story/kudos-count";
import routes from "~/routes/web";

/** The chapters under each part of the story, the first part open; a part offers its own EPUB. */
export function Chapters(
	handle: Handle<{ story: Story; parts: StoryPage["parts"]; kudos: StoryPage["kudos"] }>,
) {
	return () => {
		let { kudos, parts, story } = handle.props;
		return (
			<section class="story-toc" aria-labelledby="chapters" data-story={story.slug}>
				<h2 id="chapters">Chapters</h2>
				{parts.map((group, index) => {
					let words = group.chapters.reduce((sum, chapter) => sum + chapter.word_count, 0);
					return (
						<div class="story-part">
							<details open={index === 0}>
								<summary>
									<h3>{group.part?.title ?? "Chapters"}</h3>
									<span class="meta">
										{chapterCount(group.chapters.length)} · {readingTime(words)}
									</span>
								</summary>
								<ol>
									{group.chapters.map((chapter) => (
										<li>
											<a
												href={chapterHref(story.slug, chapter)}
												data-chapter={chapter.number}
												data-published={chapter.published_at ?? undefined}
											>
												<span class="number">{chapter.number}</span>
												<span>{chapter.title}</span>
												<KudosCount count={kudos.get(chapter.id) ?? 0} />
												<span class="time">{readingTime(chapter.word_count)}</span>
											</a>
										</li>
									))}
								</ol>
							</details>
							{group.part ? (
								<p class="story-part-ebook">
									<a
										href={routes.partEbook.href({
											story: story.slug,
											part: String(group.part.position + 1),
										})}
										download
										aria-label={`EPUB of ${group.part.title}`}
									>
										EPUB
									</a>
								</p>
							) : null}
						</div>
					);
				})}
			</section>
		);
	};
}
