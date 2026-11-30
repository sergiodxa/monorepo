/**
 * The conversation under a Saltbox post: the comments readers left, threaded with the
 * author's replies marked, and the "Leave a reply" form. The form posts back to the post,
 * which acknowledges the comment as held for moderation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { leading, pretty, text } from "@sdxc/u/typography";
import { Avatar, Badge, Button, Callout, TextArea, TextField } from "@sdxc/ui";
import { CommentThread } from "@sdxc/ui/blog";

import type { DemoBlogPost } from "~/app/services/demo-blogs";
import type { DemoBlogContext } from "~/resources/views/demo-blogs";
import type { SaltboxComment } from "~/resources/views/demo-blogs/saltbox/community";

import { REPLY_FRAGMENT, REPLY_TO_PARAM } from "~/app/http/controllers/demo-blogs/comment";
import { commentsOf, countComments } from "~/resources/views/demo-blogs/saltbox/community";
import { textLink } from "~/resources/views/demo-blogs/saltbox/parts";

namespace Comments {
	export interface Props {
		post: DemoBlogPost;
		context: DemoBlogContext;
		/** A comment was just posted, so the form says it is held for moderation. */
		commented: boolean;
	}
}

/**
 * "5 responses to “Title”", every comment threaded under it, then the reply form. A reply
 * link names its comment in `?replyto=`, which moves the form under that comment; an id the
 * post does not hold leaves the form at the end.
 */
export function Comments(handle: Handle<Comments.Props>) {
	return () => {
		let { commented, context, post } = handle.props;
		let comments = commentsOf(post);
		let count = countComments(post);
		let replyTo = findComment(
			comments,
			new URL(context.request.url).searchParams.get(REPLY_TO_PARAM),
		);
		return (
			<section
				id="comments"
				aria-labelledby="comments-title"
				data-slot="comments"
				mix={[vstack({ gap: 6, align: "stretch" })]}
			>
				<h2
					id="comments-title"
					mix={[m(0), pretty(), raw({ fontSize: "1.25rem" }), fg("neutral.emphasis")]}
				>
					{count === 0
						? `No responses to “${post.title}” yet`
						: `${count} ${count === 1 ? "response" : "responses"} to “${post.title}”`}
				</h2>
				{comments.length > 0 ? (
					<CommentThread
						aria-labelledby="comments-title"
						mix={[
							raw({
								"--ui-comment-thread-body-font-family": "var(--demo-blog-reading-font)",
								"--ui-comment-thread-rule-color": "var(--ui-neutral-border)",
							}),
						]}
					>
						{comments.map((comment) => (
							<CommentItem
								key={comment.id}
								comment={comment}
								context={context}
								post={post}
								replyTo={replyTo}
							/>
						))}
					</CommentThread>
				) : null}
				{replyTo === null ? (
					<ReplyForm post={post} context={context} commented={commented} replyTo={null} />
				) : null}
			</section>
		);
	};
}

namespace CommentItem {
	export interface Props {
		comment: SaltboxComment;
		post: DemoBlogPost;
		context: DemoBlogContext;
		/** The comment the reader is replying to, whose form opens under it. */
		replyTo: SaltboxComment | null;
	}
}

/**
 * One comment and its replies, each linking to itself and offering a reply. The comment being
 * replied to trades its Reply link for the form, open under its own body.
 */
function CommentItem(handle: Handle<CommentItem.Props>) {
	return () => {
		let { comment, context, post, replyTo } = handle.props;
		let replies = comment.replies ?? [];
		let replying = replyTo?.id === comment.id;
		let permalink = context.href(post.path);
		return (
			<CommentThread.Comment id={comment.id} byAuthor={comment.byAuthor}>
				<CommentThread.Header>
					<Avatar size="sm">
						<Avatar.Fallback>{initials(comment.author)}</Avatar.Fallback>
					</Avatar>
					<CommentThread.Author href={comment.website}>{comment.author}</CommentThread.Author>
					{comment.byAuthor ? (
						<Badge color="brand" variant="secondary">
							<Badge.Text>Author</Badge.Text>
						</Badge>
					) : null}
					<CommentThread.Permalink href={`${context.href(post.path)}#${comment.id}`}>
						<CommentThread.Date dateTime={comment.date}>
							{commentDate(comment.date)}
						</CommentThread.Date>
					</CommentThread.Permalink>
				</CommentThread.Header>
				<CommentThread.Body>
					{comment.body.map((paragraph) => (
						<p>{paragraph}</p>
					))}
				</CommentThread.Body>
				{replying ? (
					<ReplyForm post={post} context={context} commented={false} replyTo={comment} />
				) : (
					<CommentThread.Footer>
						<a
							href={`${permalink}?${REPLY_TO_PARAM}=${comment.id}#${REPLY_FRAGMENT}`}
							mix={[textLink()]}
						>
							Reply<span mix={[visuallyHidden()]}> to {comment.author}</span>
						</a>
					</CommentThread.Footer>
				)}
				{replies.length > 0 ? (
					<CommentThread.Replies>
						{replies.map((reply) => (
							<CommentItem
								key={reply.id}
								comment={reply}
								context={context}
								post={post}
								replyTo={replyTo}
							/>
						))}
					</CommentThread.Replies>
				) : null}
			</CommentThread.Comment>
		);
	};
}

namespace ReplyForm {
	export interface Props {
		post: DemoBlogPost;
		context: DemoBlogContext;
		commented: boolean;
		/** The comment this reply answers, or `null` for a new comment at the end. */
		replyTo: SaltboxComment | null;
	}
}

/**
 * "Leave a reply", posted to the post's own address and acknowledged as held for moderation.
 * Answering a comment, it is titled with whom it replies to, carries that comment's id as
 * `parent`, and offers a way back to a new comment.
 */
function ReplyForm(handle: Handle<ReplyForm.Props>) {
	return () => {
		let { commented, context, post, replyTo } = handle.props;
		let permalink = context.href(post.path);
		return (
			<div
				id={REPLY_FRAGMENT}
				data-slot="reply-form"
				mix={[
					vstack({ gap: 4, align: "stretch" }),
					raw({
						padding: "1.25rem",
						borderRadius: "var(--ui-radius-lg)",
						border: "1px solid var(--ui-neutral-border)",
						backgroundColor: "var(--ui-neutral-bg-tint-hover)",
						scrollMarginBlockStart: "5rem",
					}),
				]}
			>
				<div
					mix={[
						hstack({ gap: 3, align: "baseline", justify: "between" }),
						raw({ flexWrap: "wrap" }),
					]}
				>
					<h3 mix={[m(0), raw({ fontSize: "1.0625rem" }), fg("neutral.emphasis")]}>
						{replyTo === null ? "Leave a reply" : `Reply to ${replyTo.author}`}
					</h3>
					{replyTo === null ? null : (
						<a href={`${permalink}#${replyTo.id}`} mix={[textLink(), text("sm")]}>
							Cancel reply
						</a>
					)}
				</div>
				{commented ? (
					<Callout kind="tip">
						<Callout.Title>Thanks, your comment is awaiting moderation</Callout.Title>
						<p>It will show here once I've read it, usually within a day.</p>
					</Callout>
				) : null}
				<p mix={[m(0), text("sm"), fg("neutral.muted"), leading("relaxed")]}>
					Your email address will not be published. Comments are read before they appear.
				</p>
				<form method="post" action={permalink} mix={[vstack({ gap: 4, align: "stretch" })]}>
					{replyTo === null ? null : <input type="hidden" name="parent" value={replyTo.id} />}
					<div mix={[vstack({ gap: 1, align: "stretch" })]}>
						<label htmlFor="reply-comment" mix={[text("sm"), fg("neutral.emphasis")]}>
							Comment
						</label>
						<TextArea id="reply-comment" name="comment" rows={5} required />
					</div>
					<div
						mix={[
							raw({
								display: "grid",
								gap: "1rem",
								gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 11rem), 1fr))",
							}),
						]}
					>
						<TextField name="author" autoComplete="name" required>
							<TextField.Label>Name</TextField.Label>
						</TextField>
						<TextField name="email" type="email" autoComplete="email" required>
							<TextField.Label>Email</TextField.Label>
						</TextField>
						<TextField name="website" type="url" autoComplete="url">
							<TextField.Label>Website</TextField.Label>
						</TextField>
					</div>
					<div mix={[hstack({ gap: 3, align: "center" })]}>
						<Button type="submit" color="brand">
							Post comment
						</Button>
					</div>
				</form>
			</div>
		);
	};
}

/**
 * The comment with `id` anywhere in a thread, replies included.
 *
 * @returns The comment, or `null` when `id` is missing or names no comment of the post.
 */
function findComment(comments: SaltboxComment[], id: string | null): SaltboxComment | null {
	if (id === null) return null;
	for (let comment of comments) {
		if (comment.id === id) return comment;
		let nested = findComment(comment.replies ?? [], id);
		if (nested !== null) return nested;
	}
	return null;
}

/**
 * Up to two initials from a commenter's name, for the avatar.
 *
 * @example initials("Marisol Quint") // "MQ"
 * @example initials("Gus") // "G"
 */
function initials(name: string): string {
	return name
		.split(/\s+/)
		.slice(0, 2)
		.map((word) => word.charAt(0).toUpperCase())
		.join("");
}

/**
 * A comment's time as the thread prints it, read as written so no time zone moves it.
 *
 * @example commentDate("2026-11-04T14:22") // "November 4, 2026 at 2:22 PM"
 */
export function commentDate(date: string): string {
	let value = new Date(`${date}:00Z`);
	let day = value.toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
		timeZone: "UTC",
	});
	let time = value.toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
		timeZone: "UTC",
	});
	return `${day} at ${time}`;
}
