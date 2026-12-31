/**
 * CMS controller for the comment moderation queue: lists readers' comments by status with the
 * story, chapter and paragraph each is about and why it was held, and applies a moderator's
 * decision: approve, hide, mark as spam or delete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { inList } from "remix/data-table";
import { createController } from "remix/router";

import type { CMSCommentsView as View } from "~/resources/views/cms/comments";

import { getAuthUser } from "~/app/http/middleware/auth";
import { flashToast } from "~/app/http/toast";
import {
	COMMENT_QUEUES,
	CommentDecisionSchema,
	CommentQueueSchema,
} from "~/app/http/validators/cms/comment";
import jobs from "~/app/jobs";
import { deleteComment, moderateComment } from "~/app/services/stories/comments";
import { commentsTag } from "~/app/services/stories/purges";
import { blockAnchor } from "~/resources/components/stories/story-block";
import { CMSCommentsView } from "~/resources/views/cms/comments";
import { chapterHref } from "~/resources/views/stories/parts";
import routes from "~/routes/web";

/** What the toast after each decision says, echoing the button the moderator pressed. */
const DECISION_TOASTS = {
	approve: "Comment approved",
	hide: "Comment hidden",
	spam: "Comment marked as spam",
} as const;

/** The queue a decision returns to, read from the form that made it. */
async function queueOf(form: FormData | null): Promise<View.Status> {
	let parsed = await validate(form ?? new FormData(), CommentQueueSchema);
	return isFailure(parsed) ? "pending" : parsed.data.status;
}

/** The queue's address, so a decision lands the moderator back where they were. */
function queueHref(status: View.Status): string {
	return `${routes.cms.comments.index.href()}?status=${status}`;
}

/**
 * Moderation screens. Reads answer with HTML; a decision answers See Other back to the queue
 * it was made from, so a reload never repeats it.
 */
export default createController(routes.cms.comments, {
	/** The CMS route group enforces authentication and the admin role. */
	middleware: [],

	actions: {
		/**
		 * Lists one queue, pending by default, each comment with its commenter, where it was left
		 * and why it waits, and how many every queue holds for the tabs.
		 */
		index: async (ctx) => {
			let query = await validate(ctx.url.searchParams, CommentQueueSchema);
			let status = isFailure(query) ? "pending" : query.data.status;

			let [rows, totals] = await Promise.all([
				ctx.models.storyComments.withStatus(status),
				Promise.all(
					COMMENT_QUEUES.map((queue) =>
						ctx.models.storyComments.query().where({ status: queue }).count(),
					),
				),
			]);
			let ids = (values: Array<string | null>) => [
				...new Set(values.filter((value) => value !== null)),
			];
			let userIds = ids(rows.map((row) => row.user_id));
			let storyIds = ids(rows.map((row) => row.story_id));
			let chapterIds = ids(rows.map((row) => row.chapter_id));
			let [users, stories, chapters] = await Promise.all([
				userIds.length === 0 ? [] : ctx.models.users.query().where(inList("id", userIds)).all(),
				storyIds.length === 0 ? [] : ctx.models.stories.query().where(inList("id", storyIds)).all(),
				chapterIds.length === 0
					? []
					: ctx.models.chapters.query().where(inList("id", chapterIds)).all(),
			]);
			let people = new Map(users.map((user) => [user.id, user]));
			let storyById = new Map(stories.map((story) => [story.id, story]));
			let chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));

			let items: Array<View.Item> = rows.flatMap((row) => {
				let story = storyById.get(row.story_id);
				if (story === undefined) return [];
				let chapter = row.chapter_id ? chapterById.get(row.chapter_id) : undefined;
				let person = row.user_id ? people.get(row.user_id) : undefined;
				let page = chapter
					? chapterHref(story.slug, chapter)
					: routes.story.href({ story: story.slug });
				return [
					{
						id: row.id,
						author: person ? `${person.display_name} (@${person.username})` : "Deleted account",
						body: row.body,
						quote: row.quote,
						where: chapter ? `${story.title} · Chapter ${chapter.number}` : story.title,
						href: row.block_id ? `${page}#${blockAnchor(row.block_id)}` : page,
						reason: row.review_reason,
						reply: row.parent_id !== null,
						createdAt: row.created_at,
						action: routes.cms.comments.update.href({ id: row.id }),
						deleteAction: routes.cms.comments.destroy.href({ id: row.id }),
					},
				];
			});
			let counts = Object.fromEntries(
				COMMENT_QUEUES.map((queue, index) => [queue, totals[index] ?? 0]),
			) as View.Counts;
			return ctx.render(CMSCommentsView, { url: ctx.url, status, counts, items });
		},

		/**
		 * Approves, hides or marks a comment as spam; an unknown one changes nothing. A reply
		 * approved is visible from now on, so whoever it answers is told.
		 */
		update: async (ctx) => {
			let form = ctx.get(FormData);
			let back = queueHref(await queueOf(form));
			let parsed = await validate(form ?? new FormData(), CommentDecisionSchema);
			if (isFailure(parsed)) return redirect(back, { status: redirect.Status.SeeOther });
			let comment = await ctx.models.storyComments.find(ctx.params.id ?? "");
			let found = await moderateComment(ctx.models, ctx.params.id ?? "", parsed.data.decision);
			if (found) flashToast(DECISION_TOASTS[parsed.data.decision]);
			if (found && comment !== null) ctx.cache.purgeLater(commentsTag(comment));
			if (found && parsed.data.decision === "approve" && comment?.parent_id) {
				await ctx.jobs.enqueue(jobs.stories.notifyReply, { commentId: comment.id });
			}
			return redirect(back, { status: redirect.Status.SeeOther });
		},

		/** Deletes a comment; one with replies stays in its thread as `[deleted]`. */
		destroy: async (ctx) => {
			let back = queueHref(await queueOf(ctx.get(FormData)));
			let user = getAuthUser();
			if (user === null) return redirect(back, { status: redirect.Status.SeeOther });
			let comment = await ctx.models.storyComments.find(ctx.params.id ?? "");
			let deleted = await deleteComment(ctx.models, ctx.params.id ?? "", user, true);
			if (!isFailure(deleted)) flashToast("Comment deleted");
			if (!isFailure(deleted) && comment !== null) ctx.cache.purgeLater(commentsTag(comment));
			return redirect(back, { status: redirect.Status.SeeOther });
		},
	},
});
