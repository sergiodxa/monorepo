/**
 * HTTP controllers for readers' comments on stories and chapters: the published thread and the
 * per-paragraph counts, cached until a comment changes; the thread as one reader sees it, never
 * cached; a new comment; and a reader's edit or deletion of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction, createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { StoryComment } from "~/app/models/story-comments";
import type { CommentTarget, PostOutcome } from "~/app/services/stories/comments";

import { storyNotFound } from "~/app/http/controllers/story";
import { getAuthUser } from "~/app/http/middleware/auth";
import { currentEnv, getEnv } from "~/app/http/middleware/env";
import {
	ChapterParamsSchema,
	chapterSegment,
	StoryParamsSchema,
} from "~/app/http/validators/stories";
import {
	CommentChangeSchema,
	CommentThreadQuerySchema,
	NewCommentSchema,
} from "~/app/http/validators/story-comments";
import { PUBLISHED_COMMENTS, TAGS } from "~/app/initializers/cache";
import { readerCookie } from "~/app/initializers/reader-cookie";
import jobs from "~/app/jobs";
import abilities from "~/app/policies/abilities";
import { accountPortalUrl } from "~/app/services/account-portal";
import { likerHashes } from "~/app/services/stories/comment-likes";
import {
	blockByAnchor,
	commentTarget,
	countShown,
	deleteComment,
	editComment,
	loadThread,
	postComment,
	quoteOf,
	subjectOf,
} from "~/app/services/stories/comments";
import { commentsTag } from "~/app/services/stories/purges";
import { blockAnchor } from "~/resources/components/stories/story-block";
import { signInId, StoryCommentsView } from "~/resources/views/stories/comments";
import { chapterHref } from "~/resources/views/stories/story";
import routes from "~/routes/web";

/** A thread as one reader sees it, so no cache anywhere keeps it. */
const THREAD_HEADERS = { "cache-control": "no-store", "x-robots-tag": "noindex" };

/** Where a thread sits on its reading page: `end`, or a paragraph's anchor for its dialog. */
type Place = string;

/** The reading page a target's comments belong to. */
function readingHrefOf(target: CommentTarget): string {
	return target.chapter === null
		? routes.story.href({ story: target.story.slug })
		: chapterHref(target.story.slug, target.chapter);
}

/** The thread's own page, which a reader without script reads and writes on. */
function threadHrefOf(target: CommentTarget, place: Place): string {
	let href =
		target.chapter === null
			? routes.storyComments.index.href({ story: target.story.slug })
			: routes.chapterComments.index.href({
					story: target.story.slug,
					chapter: `${target.chapter.number}-${target.chapter.slug}`,
				});
	return place === "end" ? href : `${href}?block=${place}`;
}

/** What a page tells the reader after a write: a notice, and the comment to bring into view. */
interface Answer {
	notice?: string;
	comment?: string;
}

/** Where a write came from: a thread's frame, the thread's own page, or the reading page. */
type View = "frame" | "page" | "reading";

/** Whether the request is a frame of the reading page reloading, which the runtime marks. */
function fromFrame(ctx: AppContext): boolean {
	return ctx.request.headers.get("x-remix-frame") === "true";
}

/** The thread with `params` added to its query, which may already name a paragraph. */
function withQuery(href: string, params: URLSearchParams): string {
	let query = params.toString().replaceAll("=&", "&").replace(/=$/, "");
	if (query === "") return href;
	return `${href}${href.includes("?") ? "&" : "?"}${query}`;
}

/** The thread as one reader sees it, the fragment the reading page frames once they write. */
function readerHrefOf(target: CommentTarget, place: Place): string {
	return withQuery(threadHrefOf(target, place), new URLSearchParams({ frame: "", you: "" }));
}

/**
 * Where a write sends the reader back to. A frame gets the reader's thread back, naming the
 * notice and the comment to bring into view; the thread's own page gets itself with the notice
 * and the comment's anchor; anything else goes to the reading page's comments.
 *
 * @param target The story and chapter.
 * @param place Where the thread sits.
 * @param view Where the reader wrote from.
 * @param answer What to tell them.
 */
function answerHref(target: CommentTarget, place: Place, view: View, answer: Answer): string {
	let params = new URLSearchParams();
	if (answer.notice) params.set("notice", answer.notice);
	if (view === "frame") {
		if (answer.comment) params.set("comment", answer.comment);
		return withQuery(readerHrefOf(target, place), params);
	}
	if (view === "reading") return `${readingHrefOf(target)}#comments`;
	let href = withQuery(threadHrefOf(target, place), params);
	return answer.comment ? `${href}#comment-${answer.comment}` : href;
}

/** Where the reader wrote from, as the frame header and the form's `view` field tell. */
function viewOf(ctx: AppContext, field: unknown): View {
	if (fromFrame(ctx)) return "frame";
	return field === "page" ? "page" : "reading";
}

/** A 303 to `href`, the answer to every write so a reload never repeats it. */
function seeOther(href: string): Response {
	return redirect(href, { status: redirect.Status.SeeOther });
}

/**
 * The story, or the story and chapter, a comments URL names, when readers can open it now.
 *
 * @param ctx The request.
 * @param url The URL's params: a story's slug, and a chapter's segment for a chapter.
 */
async function targetFromParams(
	ctx: AppContext,
	url: { story?: string; chapter?: string },
): Promise<CommentTarget | null> {
	let now = new Date().toISOString();
	if (url.chapter === undefined) {
		let params = await validate({ story: url.story }, StoryParamsSchema);
		if (isFailure(params)) return null;
		return commentTarget(ctx.models, params.data.story, null, now);
	}
	let params = await validate({ story: url.story, chapter: url.chapter }, ChapterParamsSchema);
	if (isFailure(params)) return null;
	let segment = chapterSegment(params.data.chapter);
	if (segment === null) return null;
	return commentTarget(ctx.models, params.data.story, segment.number, now);
}

/** The hashes the likes a reader gave this story's or chapter's comments are stored under. */
async function readerHashes(
	ctx: AppContext,
	target: CommentTarget,
	userId: string | null,
): Promise<Array<string>> {
	let secret = getEnv("COOKIE_SESSION_SECRET");
	let cookie = readerCookie(secret, getEnv("IS_PROD"));
	let token = await cookie.parse(ctx.request.headers.get("cookie"));
	let where = { story_id: target.story.id, chapter_id: target.chapter?.id ?? null };
	return likerHashes(secret, where, { userId, token });
}

/** What a thread's query asks for, as parsed from the URL or made for a refused comment. */
interface ThreadQuery {
	block?: string;
	frame?: string;
	you?: string;
	notice?: StoryCommentsView.Notice;
	focus?: string;
	comment?: string;
}

/** A comment a frame sent that was not posted: where it was going, why, its text, and whom it answered. */
interface Refused {
	place: Place;
	notice: StoryCommentsView.Notice;
	parent: string | null;
	body: string;
}

/** The reader's thread a refused comment comes back in, its form open where it was written. */
function refusedQuery(refused: Refused): ThreadQuery {
	return {
		block: refused.place === "end" ? undefined : refused.place,
		frame: "",
		you: "",
		notice: refused.notice,
		focus: refused.parent ? `reply:${refused.parent}` : "compose",
	};
}

/**
 * Answers a comment that was not posted. A frame gets the reader's thread back at once with the
 * notice and the text still in the box, so nothing they wrote is lost; elsewhere it is a 303
 * with the notice.
 */
async function refuse(
	ctx: AppContext,
	target: CommentTarget,
	where: { place: Place; view: View; form: FormData },
	notice: StoryCommentsView.Notice,
): Promise<Response> {
	if (where.view !== "frame")
		return seeOther(answerHref(target, where.place, where.view, { notice }));
	let body = where.form.get("body");
	let parent = where.form.get("answering") ?? where.form.get("parent");
	return renderThread(ctx, target, {
		place: where.place,
		notice,
		body: typeof body === "string" ? body : "",
		parent: typeof parent === "string" && parent !== "" ? parent : null,
	});
}

/**
 * Renders a thread: the end-of-page thread, or with `?block=` one paragraph's. `?frame` answers
 * the published thread alone, the same for every reader and cached until a comment changes;
 * `?frame&you` answers the thread as the reader sees it. Without `?frame` the thread is a page
 * of its own, for a browser running no script.
 */
async function renderThread(
	ctx: AppContext,
	target: CommentTarget,
	refused: Refused | null = null,
): Promise<Response> {
	let parsed = refused ? null : await validate(ctx.url.searchParams, CommentThreadQuerySchema);
	if (parsed !== null && isFailure(parsed)) return storyNotFound(ctx);
	let query: ThreadQuery = refused ? refusedQuery(refused) : (parsed?.data ?? {});
	let block =
		query.block && target.chapter
			? await blockByAnchor(ctx.models, target.chapter.id, query.block)
			: null;
	if (query.block && block === null) return storyNotFound(ctx);

	let frame = query.frame !== undefined;
	let part: StoryCommentsView.Part = "page";
	if (frame) part = query.you === undefined ? "published" : "reader";
	let user = part === "published" ? null : getAuthUser();
	let subject = subjectOf(target, block?.id ?? null);
	let hashes = part === "published" ? [] : await readerHashes(ctx, target, user?.id ?? null);
	let comments = await loadThread(ctx.models, subject, { user, hashes }, new Date());
	let place: Place = block ? blockAnchor(block.id) : "end";
	let readingHref = readingHrefOf(target);
	let writable = user !== null && ctx.access.can(abilities.comments.create);
	let closed = target.story.comments === "closed";
	let honeypot = writable && !closed ? await ctx.honeypot.issue() : null;
	let returnTo = frame
		? `${readingHref}#${place === "end" ? "comments" : place}`
		: threadHrefOf(target, place);
	let blockModel = block ? { anchor: blockAnchor(block.id), text: quoteOf(block.markdown) } : null;
	let focus = query.focus ?? null;
	let replyTo = focus?.startsWith("reply:") ? focus.slice("reply:".length) : null;

	let model: StoryCommentsView.Model = {
		part,
		title: target.chapter ? `${target.chapter.title} · ${target.story.title}` : target.story.title,
		readingHref,
		action: ctx.url.pathname,
		readerHref: readerHrefOf(target, place),
		focus: focusId(focus, replyTo, user, blockModel),
		reveal: part === "published" ? null : (query.comment ?? null),
		draft: refused ? { parent: refused.parent, body: refused.body } : null,
		replyTo: user === null ? null : replyTo,
		block: blockModel,
		comments,
		count: countShown(comments),
		viewer:
			user === null
				? null
				: {
						name: user.display_name,
						username: user.username,
						profileHref: accountPortalUrl(getEnv("CLIENT_ID"), new URL(readingHref, ctx.url)),
					},
		closed,
		honeypot: honeypot === null || isFailure(honeypot) ? null : honeypot.data,
		loginAction: routes.auth.login.action.href(null, { searchParams: { next: returnTo } }),
		notice: part === "published" ? null : (query.notice ?? null),
	};
	if (part !== "published") {
		let status = refused ? 422 : 200;
		return ctx.render(StoryCommentsView, model, { status, headers: THREAD_HEADERS });
	}
	ctx.cache(
		PUBLISHED_COMMENTS,
		commentsTag({ story_id: target.story.id, chapter_id: target.chapter?.id ?? null }),
	);
	return ctx.render(StoryCommentsView, model, { headers: { "x-robots-tag": "noindex" } });
}

/**
 * The id of the field the reader's thread puts the cursor in: the reply box, the new comment's
 * box, or "Sign in to comment" for a signed-out reader, who has neither.
 */
function focusId(
	focus: string | null,
	replyTo: string | null,
	user: unknown,
	block: StoryCommentsView.Model["block"],
): string | null {
	if (focus === null) return null;
	if (user === null) return signInId({ block });
	if (replyTo !== null) return `reply-${replyTo}-body`;
	return `comment-${block?.anchor ?? "end"}-body`;
}

/**
 * Takes a new comment through sign-in, the honeypot, validation and moderation, and answers
 * with a 303 back to the thread, naming the comment or why it was not posted. A filled trap
 * answers like a quiet success, so a bot learns nothing.
 */
async function createComment(ctx: AppContext, target: CommentTarget): Promise<Response> {
	let form = ctx.get(FormData) ?? new FormData();
	let view = viewOf(ctx, form.get("view"));
	let anchor = form.get("block");
	let place: Place = typeof anchor === "string" && /^p-[a-z0-9]+$/.test(anchor) ? anchor : "end";

	let user = getAuthUser();
	if (user === null) {
		let next = view === "page" ? threadHrefOf(target, place) : `${readingHrefOf(target)}#comments`;
		return seeOther(routes.auth.login.index.href(null, { searchParams: { next } }));
	}
	if (!ctx.access.can(abilities.comments.create)) return new Response("Forbidden", { status: 403 });

	let trap = ctx.honeypotOutcome;
	if (isFailure(trap)) {
		ctx.log.set({ comment: { outcome: "honeypot", reason: trap.error.code } });
		if (trap.error.code === "trap-filled") return seeOther(answerHref(target, place, view, {}));
		return refuse(ctx, target, { place, view, form }, "failed");
	}

	let parsed = await validate(form, NewCommentSchema);
	if (isFailure(parsed)) return refuse(ctx, target, { place, view, form }, "invalid");
	let block =
		parsed.data.block && target.chapter
			? await blockByAnchor(ctx.models, target.chapter.id, parsed.data.block)
			: null;
	if (parsed.data.block && block === null) {
		return refuse(ctx, target, { place: "end", view, form }, "invalid");
	}

	let outcome = await postComment(
		ctx.models,
		{
			commenter: currentEnv()?.COMMENTER_RATE_LIMITER,
			network: currentEnv()?.COMMENT_NETWORK_RATE_LIMITER,
		},
		{ target, body: parsed.data.body, block, parentId: parsed.data.parent ?? null },
		{
			user,
			network: ctx.ip?.network({ v4: 32, v6: 64 }).toString() ?? "unknown",
			ip: ctx.ip?.toString(),
			userAgent: ctx.request.headers.get("user-agent") ?? undefined,
			renderedAt: trap.data.renderedAt,
			secret: getEnv("COOKIE_SESSION_SECRET"),
		},
	);
	ctx.log.set({ comment: logOf(outcome) });
	if (outcome.kind === "published") ctx.cache.purgeLater(commentsTag(outcome.comment));
	if (outcome.kind === "refused" || outcome.kind === "failed") {
		return refuse(ctx, target, { place, view, form }, refusalNotice(outcome));
	}
	if (!outcome.comment.is_author) {
		await ctx.jobs.enqueue(jobs.stories.notifyComment, { commentId: outcome.comment.id });
	}
	if (outcome.kind === "published" && outcome.comment.parent_id !== null) {
		await ctx.jobs.enqueue(jobs.stories.notifyReply, { commentId: outcome.comment.id });
	}
	return seeOther(answerHref(target, place, view, answerOf(outcome)));
}

/** What the log records about a comment sent, never its text. */
function logOf(outcome: PostOutcome): Record<string, string> {
	switch (outcome.kind) {
		case "published":
			return { outcome: "published" };
		case "held":
			return { outcome: "held", reason: outcome.comment.review_reason ?? "" };
		case "refused":
			return { outcome: "refused", reason: outcome.reason };
		case "failed":
			return { outcome: "failed", error: outcome.error.message };
	}
}

/** What the thread tells the reader after a comment was saved, published or held. */
function answerOf(outcome: Extract<PostOutcome, { kind: "published" | "held" }>): Answer {
	if (outcome.kind === "held") return { comment: outcome.comment.id, notice: "held" };
	return { comment: outcome.comment.id };
}

/** Why a comment was not saved, as the notice the reader's thread shows. */
function refusalNotice(
	outcome: Extract<PostOutcome, { kind: "refused" | "failed" }>,
): StoryCommentsView.Notice {
	if (outcome.kind === "failed") return "failed";
	return outcome.reason === "parent" ? "invalid" : outcome.reason;
}

/**
 * A story's own comments: the thread on `GET` and a new comment on `POST`. A draft story
 * answers 404 to both.
 */
export default createController(routes.storyComments, {
	actions: {
		/** The story's thread, for the reader asking. */
		async index(ctx) {
			let target = await targetFromParams(ctx, ctx.params);
			return target === null ? storyNotFound(ctx) : renderThread(ctx, target);
		},

		/** A new comment on the story. */
		async action(ctx) {
			let target = await targetFromParams(ctx, ctx.params);
			return target === null ? storyNotFound(ctx) : createComment(ctx, target);
		},
	},
});

/**
 * A chapter's comments: the thread on `GET`, the chapter's or one paragraph's, and a new
 * comment on `POST`. A chapter readers cannot open yet answers 404 to both.
 */
export let chapterController = createController(routes.chapterComments, {
	actions: {
		/** The chapter's thread, or one paragraph's, for the reader asking. */
		async index(ctx) {
			let target = await targetFromParams(ctx, ctx.params);
			return target === null ? storyNotFound(ctx) : renderThread(ctx, target);
		},

		/** A new comment on the chapter or one of its paragraphs. */
		async action(ctx) {
			let target = await targetFromParams(ctx, ctx.params);
			return target === null ? storyNotFound(ctx) : createComment(ctx, target);
		},
	},
});

/**
 * Published comments per paragraph, keyed by the paragraph's anchor, which the reading page
 * draws in the margin. The counts are the same for every reader, so they are cached.
 */
export let countsAction = createAction(routes.chapterCommentCounts, async (ctx) => {
	let target = await targetFromParams(ctx, ctx.params);
	if (target === null || target.chapter === null) return new Response(null, { status: 404 });
	let counts = await ctx.models.storyComments.publishedPerBlock(target.chapter.id);
	ctx.cache(PUBLISHED_COMMENTS, TAGS.comments(target.chapter.id));
	return Response.json({
		counts: Object.fromEntries([...counts].map(([id, count]) => [blockAnchor(id), count])),
	});
});

/** The reading target and the place in it where a stored comment shows. */
async function placeOfComment(
	ctx: AppContext,
	comment: StoryComment,
): Promise<{ target: CommentTarget; place: Place } | null> {
	let story = await ctx.models.stories.find(comment.story_id);
	if (story === null) return null;
	let chapter = comment.chapter_id ? await ctx.models.chapters.find(comment.chapter_id) : null;
	let place: Place = comment.block_id ? blockAnchor(comment.block_id) : "end";
	return { target: { story, chapter }, place };
}

/**
 * A signed-in reader's own comment: `PUT` edits it within the edit window and `DELETE` removes
 * it; both answer a 303 back to where it shows. Someone else's comment answers 404.
 */
export let commentController = createController(routes.storyComment, {
	actions: {
		/** Saves the edit, which waits for review again when it adds contact details. */
		async update(ctx) {
			let user = getAuthUser();
			if (user === null) return seeOther(routes.auth.login.index.href());
			let comment = await ctx.models.storyComments.find(ctx.params.id ?? "");
			if (comment === null || comment.user_id !== user.id) return storyNotFound(ctx);
			let where = await placeOfComment(ctx, comment);
			if (where === null) return storyNotFound(ctx);

			let parsed = await validate(ctx.get(FormData) ?? new FormData(), CommentChangeSchema);
			let view = viewOf(ctx, isFailure(parsed) ? null : parsed.data.view);
			if (isFailure(parsed) || parsed.data.body === undefined) {
				return seeOther(answerHref(where.target, where.place, view, { notice: "invalid" }));
			}
			let saved = await editComment(ctx.models, comment.id, user, parsed.data.body);
			if (isFailure(saved)) {
				return seeOther(answerHref(where.target, where.place, view, { notice: "expired" }));
			}
			ctx.cache.purgeLater(commentsTag(comment));
			let notice = saved.data.status === "pending" ? "held" : undefined;
			return seeOther(answerHref(where.target, where.place, view, { notice, comment: comment.id }));
		},

		/** Deletes the comment, leaving `[deleted]` in its place when it has replies. */
		async destroy(ctx) {
			let user = getAuthUser();
			if (user === null) return seeOther(routes.auth.login.index.href());
			let comment = await ctx.models.storyComments.find(ctx.params.id ?? "");
			if (comment === null) return storyNotFound(ctx);
			let where = await placeOfComment(ctx, comment);
			let moderator = ctx.access.can(abilities.comments.moderate);
			let deleted = await deleteComment(ctx.models, comment.id, user, moderator);
			if (isFailure(deleted) || where === null) return storyNotFound(ctx);
			ctx.cache.purgeLater(commentsTag(comment));
			let parsed = await validate(ctx.get(FormData) ?? new FormData(), CommentChangeSchema);
			let view = viewOf(ctx, isFailure(parsed) ? null : parsed.data.view);
			return seeOther(answerHref(where.target, where.place, view, {}));
		},
	},
});
