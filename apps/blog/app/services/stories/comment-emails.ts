/**
 * What the emails about comments need: where a comment shows, whom a reply answers, and the
 * signed link that stops reply emails, which works from a mail client with no session.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MailError } from "@sdxc/mail";
import type { Result } from "@sdxc/result";

import { signUnsubscribeToken, verifyUnsubscribeToken } from "@sdxc/mail/unsubscribe";
import { isFailure, success } from "@sdxc/result";

import type { BlogModels } from "~/app/models";
import type { StoryComment } from "~/app/models/story-comments";
import type { CommentTarget } from "~/app/services/stories/comments";
import type { SelectUser } from "~/database/schema";

import { blockAnchor } from "~/resources/components/stories/story-block";
import routes from "~/routes/web";

/** The site an email's links open, since a mail client has no page to resolve them against. */
export const SITE = "https://sergiodxa.com";

/** The list a stop link leaves, which carries reply emails and nothing else. */
const REPLIES_LIST = "story-replies";

/** Keeps these tokens apart from everything else signed with the same secret. */
const PURPOSE = "blog-story-replies-unsubscribe:v1:";

/** The longest part of a reader's own comment an email about its reply repeats. */
const EXCERPT_MAX_LENGTH = 280;

/** A comment on its thread's page, scrolled to and highlighted; absolute. */
export function commentUrl(target: CommentTarget, comment: StoryComment): string {
	let { story, chapter } = target;
	let thread = chapter
		? routes.chapterComments.index.href({
				story: story.slug,
				chapter: `${chapter.number}-${chapter.slug}`,
			})
		: routes.storyComments.index.href({ story: story.slug });
	let url = new URL(thread, SITE);
	if (comment.block_id) url.searchParams.set("block", blockAnchor(comment.block_id));
	url.searchParams.set("comment", comment.id);
	url.hash = `comment-${comment.id}`;
	return url.href;
}

/** Where a comment sits, in words: "Chapter 7: The Match" or "the story". */
export function placeOf(target: CommentTarget): string {
	let { chapter } = target;
	return chapter ? `Chapter ${chapter.number}: ${chapter.title}` : "the story";
}

/** A comment's text for an inbox, which has no way to hide a `||spoiler||`. */
export function withoutSpoilers(body: string): string {
	return body.replace(/\|\|(?:(?!\|\|).)+\|\|/gs, "[spoiler]");
}

/** The start of a comment, enough for its writer to recognize it. */
export function excerptOf(body: string): string {
	let text = withoutSpoilers(body);
	return text.length > EXCERPT_MAX_LENGTH
		? `${text.slice(0, EXCERPT_MAX_LENGTH - 1).trimEnd()}…`
		: text;
}

/** A comment that was replied to, and who wrote it. */
export interface Answered {
	comment: StoryComment;
	user: SelectUser;
}

/**
 * Whom a reply answers. Replies share one level under their top comment, so one that opens with
 * the `@username` of someone in the thread, as the form writes it, answers that person. Any other
 * answers the top comment or, from the top comment's own writer, whoever else replied last.
 *
 * @param models The job's models.
 * @param reply The reply.
 * @returns `null` when the comment answered is gone or hidden, or is the replier's own.
 */
export async function answeredBy(
	models: BlogModels,
	reply: StoryComment,
): Promise<Answered | null> {
	if (reply.parent_id === null) return null;
	let parent = await models.storyComments.find(reply.parent_id);
	if (parent === null) return null;
	let earlier = await repliesBefore(models, reply);
	let answered = await mentioned(models, reply, earlier);
	if (answered === null && parent.user_id === reply.user_id) {
		answered = earlier.find((other) => other.user_id !== reply.user_id) ?? null;
	}
	answered ??= parent;
	if (answered.status !== "published" || answered.user_id === null) return null;
	if (answered.user_id === reply.user_id) return null;
	let user = await models.users.find(answered.user_id);
	return user === null ? null : { comment: answered, user };
}

/** The thread's visible replies before `reply` whose writers still have an account, latest first. */
async function repliesBefore(
	models: BlogModels,
	reply: StoryComment,
): Promise<Array<StoryComment>> {
	let replies = await models.storyComments
		.query()
		.where({ parent_id: reply.parent_id, status: "published" })
		.orderBy("created_at", "desc")
		.all();
	return replies.filter(
		(other) =>
			other.id !== reply.id && other.created_at <= reply.created_at && other.user_id !== null,
	);
}

/** The latest of the `earlier` replies by whoever `reply` opens by naming. */
async function mentioned(
	models: BlogModels,
	reply: StoryComment,
	earlier: Array<StoryComment>,
): Promise<StoryComment | null> {
	let name = /^@(\S+)/
		.exec(reply.body)?.[1]
		?.replace(/[.,:;!?]+$/, "")
		.toLowerCase();
	if (!name) return null;
	for (let other of earlier) {
		let writer = await models.users.find(other.user_id ?? "");
		if (writer?.username.toLowerCase() === name) return other;
	}
	return null;
}

/**
 * The page where a commenter stops reply emails, signed for them, so it opens from any mail
 * client and on any device.
 *
 * @param secret The `COOKIE_SESSION_SECRET` binding's value.
 * @param userId The commenter.
 */
export async function replyEmailsUrl(
	secret: string,
	userId: string,
): Promise<Result<string, MailError>> {
	let claims = { subject: userId, list: REPLIES_LIST };
	let token = await signUnsubscribeToken(secret, claims, { purpose: PURPOSE });
	if (isFailure(token)) return token;
	return success(new URL(routes.replyEmails.index.href({ token: token.data }), SITE).href);
}

/**
 * The commenter a stop link was signed for, or `null` for one this site did not sign.
 *
 * @param secret The `COOKIE_SESSION_SECRET` binding's value.
 * @param token The token in the link.
 */
export async function replyEmailsReader(secret: string, token: string): Promise<string | null> {
	let claims = await verifyUnsubscribeToken(secret, token, { purpose: PURPOSE });
	if (isFailure(claims) || claims.data.list !== REPLIES_LIST) return null;
	return claims.data.subject;
}
