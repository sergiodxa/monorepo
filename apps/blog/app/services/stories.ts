/**
 * Reads across a story topic and its chapter posts: the chapter list a story's page shows and
 * where one chapter sits among its siblings. Both read chapters in narrative order, so the
 * table of contents and a chapter's previous/next links always agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PostViewModel } from "~/app/http/view-models/post";
import type { BlogModels } from "~/app/models";
import type { ChapterRow } from "~/app/models/chapters";

import { topicPath } from "~/app/http/view-models/topic";
import { POST_KINDS } from "~/app/models/kinds";
import routes from "~/routes/web";

/**
 * Where a chapter sits in its story, or `null` when the chapter names no story that still
 * exists. Previews are left out of the neighbours, so a reader is never sent to a chapter
 * that is not out yet.
 *
 * @param models The invocation's models.
 * @param chapter The chapter's id, story and number.
 */
export async function chapterContext(
	models: BlogModels,
	chapter: { id: string; storyId: string; number: string },
): Promise<PostViewModel.StoryContext | null> {
	if (chapter.storyId === "") return null;
	let story = await models.stories.find(chapter.storyId);
	if (story === null) return null;

	let chapters = await models.chapters.findForStory(story.id);
	let index = chapters.findIndex((row) => row.id === chapter.id);
	let previous = index > 0 ? chapters[index - 1] : undefined;
	let next = index >= 0 ? chapters[index + 1] : undefined;

	return {
		title: story.title,
		href: topicPath(story),
		position: `${POST_KINDS.chapter.label} ${chapter.number}`,
		previous: previous ? chapterLink(previous) : null,
		next: next ? chapterLink(next) : null,
	};
}

/** A neighbouring chapter as the navigation links it. */
function chapterLink(row: ChapterRow): PostViewModel.ChapterLink {
	return {
		title: row.meta.title,
		href: routes.post.href({ postType: "chapters", postSlug: row.meta.slug }),
	};
}
