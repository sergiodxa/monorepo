/**
 * Which cached story pages a write retires. A chapter save whose place in the story stays put
 * retires that chapter and the pages that gather every chapter, so the rest stay cached; a
 * comment's change retires only its thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CacheTag } from "@sdxc/workers-cache";

import type { Chapter } from "~/app/models/chapters";
import type { StoryComment } from "~/app/models/story-comments";

import { TAGS } from "~/app/initializers/cache";

/** What every chapter page shows of the others: the chapter list and the previous and next links. */
const LISTED: ReadonlyArray<keyof Chapter> = [
	"number",
	"title",
	"slug",
	"status",
	"published_at",
	"part_id",
];

/**
 * The tags a chapter save purges. A chapter readers have never seen purges nothing; one whose
 * listing changed purges the whole story, since every chapter page lists it; any other save
 * purges the chapter's page and the story's page, feed and ebooks.
 *
 * @param storySlug The chapter's story.
 * @param before The chapter as it was.
 * @param after The chapter as saved.
 */
export function chapterPurges(storySlug: string, before: Chapter, after: Chapter): Array<CacheTag> {
	if (before.status !== "published" && after.status !== "published") return [];
	if (LISTED.some((field) => before[field] !== after[field])) return [TAGS.story(storySlug)];
	return [TAGS.chapter(after.id), TAGS.storyIndex(storySlug)];
}

/**
 * The tag of the thread a comment shows in: its chapter's, or its story's for a comment on
 * the story itself. Paragraph threads share their chapter's tag.
 */
export function commentsTag(comment: Pick<StoryComment, "story_id" | "chapter_id">): CacheTag {
	return TAGS.comments(comment.chapter_id ?? comment.story_id);
}
