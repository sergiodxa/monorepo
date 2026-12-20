/**
 * HTTP actions for a story's EPUB downloads: the whole story at `/stories/:story.epub`, and one
 * part at `/stories/:story/parts/:part.epub`. Each holds only the chapters out, cached under the
 * story's tag so publishing purges it, and only until the next scheduled chapter comes out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { EbookSource } from "~/app/services/stories/ebook";

import { storyNotFound } from "~/app/http/controllers/story";
import { PartEbookParamsSchema, StoryParamsSchema } from "~/app/http/validators/stories";
import { NotFoundViewModel } from "~/app/http/view-models/not-found";
import { TAGS } from "~/app/initializers/cache";
import { ebookFileName, ebookSource, storyEbook } from "~/app/services/stories/ebook";
import { storyCacheControl } from "~/app/services/stories/reading";
import { NotFoundView } from "~/resources/views/not-found";
import routes from "~/routes/web";

/**
 * The cover's bytes from the media bucket, or `null` when the story has no cover or its file
 * is missing, in which case the book goes out without one.
 */
async function coverOf(source: EbookSource) {
	if (source.cover === null) return null;
	let object = await env.STORY_MEDIA.get(source.cover.key);
	if (object === null) return null;
	return {
		key: source.cover.key,
		alt: source.cover.alt,
		bytes: new Uint8Array(await object.arrayBuffer()),
	};
}

/**
 * Builds and sends the book of a story or of one of its parts. A story or part with nothing
 * out answers 404; a book `@sdxc/epub` refuses is logged and answered with a 500.
 *
 * @param ctx The request's context.
 * @param slug The story's slug.
 * @param partNumber The part's 1-based position, or `null` for the whole story.
 */
async function sendEbook(ctx: AppContext, slug: string, partNumber: number | null) {
	let now = new Date();
	let source = await ebookSource(ctx.models, slug, partNumber, now.toISOString());
	if (source === null) return storyNotFound(ctx);

	let built = storyEbook({
		story: source.story,
		part: source.part,
		chapters: source.chapters,
		cover: await coverOf(source),
		url: new URL(routes.story.href({ story: source.story.slug }), ctx.url).href,
	});
	if (isFailure(built)) {
		ctx.log.fail(built.error, { story: { slug, part: partNumber, format: "epub" } });
		return ctx.render(
			NotFoundView,
			NotFoundViewModel.page({
				title: "EPUB unavailable",
				description: "This story could not be turned into an ebook. Read it online instead.",
				emoji: "📚",
			}),
			{ status: 500 },
		);
	}

	ctx.cache(
		await storyCacheControl(ctx.models, [source.story.id], now),
		TAGS.story(slug),
		TAGS.storyIndex(slug),
	);
	return new Response(built.data.stream(), {
		headers: {
			"Content-Type": "application/epub+zip",
			"Content-Disposition": `attachment; filename="${ebookFileName(source.story, source.part)}"`,
		},
	});
}

/** Serves every chapter out as one book. */
export default createAction(routes.storyEbook, async (ctx) => {
	let params = await validate({ story: ctx.params.story }, StoryParamsSchema);
	if (isFailure(params)) return storyNotFound(ctx);
	return sendEbook(ctx, params.data.story, null);
});

/** Serves one part's chapters out as a book; a position no part has answers 404. */
export const partAction = createAction(routes.partEbook, async (ctx) => {
	let params = await validate(
		{ story: ctx.params.story, part: ctx.params.part },
		PartEbookParamsSchema,
	);
	if (isFailure(params)) return storyNotFound(ctx);
	return sendEbook(ctx, params.data.story, Number(params.data.part));
});
