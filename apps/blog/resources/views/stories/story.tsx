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
import type { Handle } from "remix/component";

import { HeartIcon } from "@sdxc/icons";

import type { Chapter } from "~/app/models/chapters";
import type { StoryPage } from "~/app/services/stories/reading";

import { CommentSection } from "~/resources/components/stories/comment-section";
import { readingTime, StoryCover, StoryShell } from "~/resources/views/stories/parts";
import routes from "~/routes/web";

/**
 * A chapter's address: its number and slug under the story.
 *
 * @param slug The story's slug.
 * @param chapter The chapter.
 */
export function chapterHref(slug: string, chapter: Pick<Chapter, "number" | "slug">): string {
	return routes.chapter.href({ story: slug, chapter: `${chapter.number}-${chapter.slug}` });
}

/** A count of kudos as a heart and a number, named for screen readers; none renders nothing. */
function KudosCount(handle: Handle<{ count: number }>) {
	return () => {
		let { count } = handle.props;
		if (count === 0) return null;
		let number = count.toLocaleString("en");
		return (
			<span class="kudos-total" role="img" aria-label={`${number} kudos`}>
				<HeartIcon size="0.95em" />
				{number}
			</span>
		);
	};
}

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
				description={summary[0] ?? `${story.title}, a story in ${model.chapters} chapters.`}
				feed={{ title: story.title, href: routes.storyFeed.href({ story: story.slug }) }}
			>
				<main class="story-page">
					<aside>
						<StoryCover story={story} cover={model.cover} />
						{first ? (
							<a class="story-go" href={chapterHref(story.slug, first)}>
								Start reading
								<small>
									Chapter {first.number}: {first.title}
								</small>
							</a>
						) : null}
					</aside>
					<div>
						<h1>{story.title}</h1>
						<p class="story-facts">
							{story.status === "complete" ? "Complete" : "Ongoing"} · {model.chapters} chapters ·{" "}
							{model.words.toLocaleString("en")} words · {readingTime(model.words)}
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
						<section class="story-toc" aria-labelledby="chapters" data-story={story.slug}>
							<h2 id="chapters">Chapters</h2>
							{model.parts.map((group, index) => {
								let words = group.chapters.reduce((sum, chapter) => sum + chapter.word_count, 0);
								return (
									<div class="story-part">
										<details open={index === 0}>
											<summary>
												<h3>{group.part?.title ?? "Chapters"}</h3>
												<span class="meta">
													{group.chapters.length} chapters · {readingTime(words)}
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
															<KudosCount count={model.kudos.get(chapter.id) ?? 0} />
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
						<CommentSection href={routes.storyComments.index.href({ story: story.slug })} />
					</div>
				</main>
			</StoryShell>
		);
	};
}
