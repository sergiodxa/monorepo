/**
 * Validates story and chapter URLs. A chapter's segment is its number, optionally followed by
 * its slug, so the short form and the full one parse to the same chapter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { object, string } from "remix/data-schema";

/** A story URL's slug. */
export const StoryParamsSchema = object({ story: string() });

/** A part's ebook URL: the story's slug and the part's 1-based position. */
export const PartEbookParamsSchema = object({
	story: string(),
	part: string().refine((part) => /^[1-9]\d{0,2}$/.test(part), "Unknown part"),
});

/** A chapter URL's story slug and its `<number>` or `<number>-<slug>` segment. */
export const ChapterParamsSchema = object({ story: string(), chapter: string() });

/** The chapter segment's parts: its number and, in the full form, its slug. */
const CHAPTER_SEGMENT = /^(\d{1,4})(?:-([a-z0-9-]+))?$/;

/**
 * The number and slug a chapter segment names; `null` for a segment that names no chapter.
 *
 * @param segment The URL segment, such as `62` or `62-the-article`.
 */
export function chapterSegment(segment: string): { number: number; slug: string | null } | null {
	let match = CHAPTER_SEGMENT.exec(segment);
	if (match === null) return null;
	return { number: Number(match[1]), slug: match[2] ?? null };
}

/** A stored image's file name: its UUID and format. */
const MEDIA_FILE = /^[0-9a-f-]{36}\.(?:jpeg|png|webp)$/;

/** A story image URL's file name. */
export const StoryMediaParamsSchema = object({
	file: string().refine((file) => MEDIA_FILE.test(file), "Unknown image"),
});
