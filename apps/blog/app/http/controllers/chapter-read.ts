/**
 * HTTP action counting one anonymous read of a chapter. The reading page sends it once per
 * browser when a reader reaches the chapter's end; nothing about the reader is stored, and a
 * chapter readers cannot open yet counts nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import { ChapterParamsSchema, chapterSegment } from "~/app/http/validators/stories";
import { readableStory } from "~/app/services/stories/reading";
import routes from "~/routes/web";

/** Adds the read and answers 204; an unknown or unpublished chapter answers 404. */
export default createAction(routes.chapterRead, async (ctx) => {
	let notFound = new Response(null, { status: 404 });
	let params = await validate(
		{ story: ctx.params.story, chapter: ctx.params.chapter },
		ChapterParamsSchema,
	);
	if (isFailure(params)) return notFound;
	let segment = chapterSegment(params.data.chapter);
	if (segment === null) return notFound;

	let now = new Date().toISOString();
	let story = await readableStory(ctx.models, params.data.story, now);
	if (story === null) return notFound;
	let chapter = await ctx.models.chapters
		.readable(story.id, now)
		.where({ number: segment.number })
		.first();
	if (chapter === null) return notFound;

	await ctx.models.storyChapterReads.record(chapter.id);
	return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
});
