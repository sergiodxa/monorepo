/**
 * A story's RSS feed: one item per readable chapter, newest first, so a reader following the
 * story in a feed reader hears of each chapter the moment it comes out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RSS } from "@sdxc/rss";

import { Markdown } from "@sdxc/markdown";
import { toPlainText } from "@sdxc/markdown/plain";
import { isFailure } from "@sdxc/result";

import type { BlogModels } from "~/app/models";
import type { ChapterBlock } from "~/app/models/chapter-blocks";

import { readableStory } from "~/app/services/stories/reading";
import routes from "~/routes/web";

/**
 * What a chapter's feed item says about it: its first paragraph of narration, as plain text,
 * so a reader sees how the chapter opens.
 *
 * @param blocks The chapter's blocks in reading order.
 */
export function chapterDescription(
	blocks: ReadonlyArray<Pick<ChapterBlock, "kind" | "character_id" | "markdown">>,
): string {
	let narration = blocks.find((block) => block.kind === "paragraph" && block.character_id === null);
	if (narration === undefined) return "";
	let parsed = Markdown.parse(narration.markdown);
	if (isFailure(parsed)) return narration.markdown.trim();
	let first = parsed.data.document.children[0];
	return first ? toPlainText(first).trim() : "";
}

/**
 * The feed of a published story; `null` when no published story has the slug.
 *
 * @param models The request's models.
 * @param slug The story's slug.
 * @param now The moment that decides which chapters are out.
 * @param origin The URL the feed's links are made absolute against.
 */
export async function storyFeed(
	models: BlogModels,
	slug: string,
	now: string,
	origin: URL,
): Promise<{ storyId: string; feed: RSS.Feed } | null> {
	let story = await readableStory(models, slug, now);
	if (story === null) return null;
	let chapters = (await models.chapters.readable(story.id, now).all()).reverse();
	let blocks = await Promise.all(
		chapters.map((chapter) => models.chapterBlocks.inChapter(chapter.id)),
	);
	let home = new URL(routes.story.href({ story: story.slug }), origin).href;
	let self = new URL(routes.storyFeed.href({ story: story.slug }), origin).href;
	let summary = story.summary.split(/\n\s*\n/).find((paragraph) => paragraph.trim() !== "");

	return {
		storyId: story.id,
		feed: {
			channel: {
				title: story.title,
				description: summary?.trim() ?? story.title,
				link: home,
				language: story.language || "en",
				atomLink: { rel: "self", href: self, type: "application/rss+xml" },
				fhComplete: true,
			},
			items: chapters.map((chapter, index) => {
				let path = routes.chapter.href({
					story: story.slug,
					chapter: `${chapter.number}-${chapter.slug}`,
				});
				let url = new URL(path, origin).href;
				let description = chapterDescription(blocks[index]!);
				return {
					guid: url,
					title: `Chapter ${chapter.number}: ${chapter.title}`,
					link: url,
					...(description ? { description } : {}),
					...(chapter.published_at
						? { pubDate: new Date(chapter.published_at).toUTCString() }
						: {}),
				};
			}),
		},
	};
}
