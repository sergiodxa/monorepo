/**
 * Emails a commenter about one published reply to them, once, unless they turned reply emails
 * off. The author hears of every comment through an email of their own, so a reply to them
 * sends nothing here, and neither does one that left the page before the job ran.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure, wrap } from "@sdxc/result";
import { env } from "cloudflare:workers";

import emails from "~/app/emails";
import jobs from "~/app/jobs";
import {
	answeredBy,
	commentUrl,
	excerptOf,
	placeOf,
	replyEmailsUrl,
	withoutSpoilers,
} from "~/app/services/stories/comment-emails";
import { maskLanguage } from "~/app/services/stories/comment-language";
import { commentTarget } from "~/app/services/stories/comments";
import { STORIES_FROM } from "~/config/mail";

/**
 * Sends the email and notes it on the reply; a refused send retries in ten minutes. The secret's
 * read is awaited inside `wrap`, since the binding answers a thenable that is no `Promise`.
 */
export default createJobHandler(jobs.stories.notifyReply, async (ctx) => {
	let reply = await ctx.models.storyComments.find(ctx.input.commentId);
	if (reply === null || reply.status !== "published") return ctx.ack("The reply is not published");
	if (reply.reply_emailed_at !== null) return ctx.ack("Already emailed");

	let answered = await answeredBy(ctx.models, reply);
	if (answered === null || answered.user.role === "admin") return ctx.ack("Nobody to tell");
	if (!(await ctx.models.storyCommenters.wantsReplyEmails(answered.user.id))) {
		return ctx.ack("Reply emails are off");
	}

	let [story, chapter, writer] = await Promise.all([
		ctx.models.stories.find(reply.story_id),
		reply.chapter_id ? ctx.models.chapters.find(reply.chapter_id) : null,
		reply.user_id ? ctx.models.users.find(reply.user_id) : null,
	]);
	if (story === null || writer === null) return ctx.ack("The story or the replier is gone");
	let now = new Date().toISOString();
	let target = await commentTarget(ctx.models, story.slug, chapter?.number ?? null, now);
	if (target === null) return ctx.ack("Readers cannot open the thread");

	let secret = await wrap(async () => await env.COOKIE_SESSION_SECRET.get());
	if (isFailure(secret)) return ctx.retry({ delay: "10 minutes", cause: secret.error });
	let stopUrl = await replyEmailsUrl(secret.data, answered.user.id);
	if (isFailure(stopUrl)) return ctx.retry({ delay: "10 minutes", cause: stopUrl.error });

	let sent = await ctx.email.send(emails.stories.reply, {
		to: { email: answered.user.email, name: answered.user.display_name },
		from: STORIES_FROM,
		props: {
			storyTitle: story.title,
			place: placeOf(target),
			replier: writer.display_name,
			body: maskLanguage(withoutSpoilers(reply.body)),
			yours: excerptOf(maskLanguage(answered.comment.body)),
			url: commentUrl(target, reply),
			stopUrl: stopUrl.data,
		},
	});
	if (isFailure(sent)) return ctx.retry({ delay: "10 minutes", cause: sent.error });
	await ctx.models.storyComments.update(reply.id, { reply_emailed_at: now });
	ctx.log.set({ comment: { reply_notified: reply.id } });
});
