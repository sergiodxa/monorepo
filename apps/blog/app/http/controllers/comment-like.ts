/**
 * HTTP action for the heart on a comment: gives a reader's like or takes it back, with no
 * account. The page's script gets the count as JSON and updates that one heart; a plain form
 * post goes back to the comment in its thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { randomToken } from "@sdxc/crypto";
import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { StoryComment } from "~/app/models/story-comments";
import type { KudosReader } from "~/app/services/stories/kudos";

import { storyNotFound } from "~/app/http/controllers/story";
import { getAuthUser } from "~/app/http/middleware/auth";
import { getEnv } from "~/app/http/middleware/env";
import { CommentLikeSchema } from "~/app/http/validators/story-comments";
import { readerCookie } from "~/app/initializers/reader-cookie";
import { likeComment, likerHashes } from "~/app/services/stories/comment-likes";
import { commentTarget } from "~/app/services/stories/comments";
import { commentsTag } from "~/app/services/stories/purges";
import { blockAnchor } from "~/resources/components/stories/story-block";
import routes from "~/routes/web";

/**
 * Where a published comment shows on its thread's own page; `null` for one readers cannot see,
 * be it held, removed, or on a chapter that is not out.
 */
async function threadOf(ctx: AppContext, comment: StoryComment | null): Promise<string | null> {
	if (comment === null || comment.status !== "published") return null;
	let [story, chapter] = await Promise.all([
		ctx.models.stories.find(comment.story_id),
		comment.chapter_id ? ctx.models.chapters.find(comment.chapter_id) : null,
	]);
	if (story === null) return null;
	let now = new Date().toISOString();
	let target = await commentTarget(ctx.models, story.slug, chapter?.number ?? null, now);
	if (target === null) return null;
	let href = target.chapter
		? routes.chapterComments.index.href({
				story: story.slug,
				chapter: `${target.chapter.number}-${target.chapter.slug}`,
			})
		: routes.storyComments.index.href({ story: story.slug });
	let block = comment.block_id ? `?block=${blockAnchor(comment.block_id)}` : "";
	return `${href}${block}#comment-${comment.id}`;
}

/** Likes the comment or takes the like back, as the form says, so a repeated send is harmless. */
export default createAction(routes.commentLike, async (ctx) => {
	let comment = await ctx.models.storyComments.find(ctx.params.id ?? "");
	let thread = await threadOf(ctx, comment);
	if (comment === null || thread === null) return storyNotFound(ctx);
	let form = await validate(ctx.get(FormData) ?? new FormData(), CommentLikeSchema);
	if (isFailure(form)) return new Response("Invalid like", { status: 422 });

	let secret = getEnv("COOKIE_SESSION_SECRET");
	let cookie = readerCookie(secret, getEnv("IS_PROD"));
	let reader: KudosReader = {
		userId: getAuthUser()?.id ?? null,
		token: await cookie.parse(ctx.request.headers.get("cookie")),
	};
	let headers = new Headers({ "cache-control": "no-store" });
	let give = form.data.like === "give";
	if (give && reader.userId === null && reader.token === null) {
		reader.token = randomToken();
		headers.set("set-cookie", await cookie.serialize(reader.token));
	}

	let hashes = await likerHashes(secret, comment, reader);
	let network = ctx.ip?.network({ v4: 32, v6: 64 }).toString() ?? "unknown";
	let like = { commentId: comment.id, hashes, network };
	if (!give) await ctx.models.storyCommentLikes.takeBack(comment.id, hashes);
	let likes = give
		? await likeComment(ctx.models, like, secret, new Date())
		: await ctx.models.storyCommentLikes.onComment(comment.id, hashes);
	ctx.cache.purgeLater(commentsTag(comment));
	let limited = give && !likes.liked;
	ctx.log.set({ comment_like: { outcome: limited ? "limited" : form.data.like } });

	if (ctx.request.headers.get("accept")?.includes("application/json")) {
		return Response.json(likes, { headers });
	}
	return redirect(thread, { status: redirect.Status.SeeOther, headers });
});
