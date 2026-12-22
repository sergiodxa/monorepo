/**
 * Emails the author about one new comment on a story, linking straight to it on its thread's
 * page, from a job so the reader who posted never waits on the mail provider. The author's own
 * comments, and any comment gone before the job runs, send nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure } from "@sdxc/result";

import emails from "~/app/emails";
import jobs from "~/app/jobs";
import { commentUrl, placeOf, SITE } from "~/app/services/stories/comment-emails";
import { STORIES_FROM } from "~/config/mail";
import { PROFILE } from "~/config/profile";
import routes from "~/routes/web";

/** Sends the email; a refused send retries in ten minutes, and the job acks once it is sent. */
export default createJobHandler(jobs.stories.notifyComment, async (ctx) => {
	let comment = await ctx.models.storyComments.find(ctx.input.commentId);
	if (comment === null || comment.is_author) return ctx.ack("Nothing to tell the author");
	if (comment.status !== "published" && comment.status !== "pending") {
		return ctx.ack(`The comment is ${comment.status}`);
	}
	let [story, chapter, user] = await Promise.all([
		ctx.models.stories.find(comment.story_id),
		comment.chapter_id ? ctx.models.chapters.find(comment.chapter_id) : null,
		comment.user_id ? ctx.models.users.find(comment.user_id) : null,
	]);
	if (story === null) return ctx.ack("The story is gone");

	let sent = await ctx.email.send(emails.stories.newComment, {
		to: { email: PROFILE.email },
		from: STORIES_FROM,
		props: {
			storyTitle: story.title,
			place: placeOf({ story, chapter }),
			commenter: user?.display_name ?? "A reader",
			body: comment.body,
			quote: comment.quote,
			reply: comment.parent_id !== null,
			held: comment.status === "pending",
			url: commentUrl({ story, chapter }, comment),
			queueUrl: new URL(routes.cms.comments.index.href(), SITE).href,
		},
	});
	if (isFailure(sent)) ctx.retry({ delay: "10 minutes", cause: sent.error });
	ctx.log.set({ comment: { notified: comment.id } });
});
