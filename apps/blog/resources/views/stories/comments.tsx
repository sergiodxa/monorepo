/**
 * View for a comment thread: a story's, a chapter's or one paragraph's. The reading page frames
 * it, first as the published thread every reader shares, then as the reader's own once they
 * write; without script the thread is a page of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Honeypot } from "@sdxc/honeypot";
import type { Handle } from "remix/component";

import { HoneypotFields } from "@sdxc/honeypot/ui";

import type { ThreadComment } from "~/app/services/stories/comments";

import { COMMENT_MAX_LENGTH } from "~/app/services/stories/comment-moderation";
import { CommentFocus } from "~/resources/components/stories/comment-focus";
import { CommentFormFrame } from "~/resources/components/stories/comment-form-frame";
import { CommentLike } from "~/resources/components/stories/comment-like";
import { CommentReader } from "~/resources/components/stories/comment-reader";
import {
	CommentComposeOpen,
	CommentThreadOpen,
} from "~/resources/components/stories/comment-thread-open";
import { COMMENT_HINT } from "~/resources/components/stories/composer-shell";
import { ParagraphCount } from "~/resources/components/stories/paragraph-count";
import { StoryShell } from "~/resources/views/stories/parts";
import routes from "~/routes/web";

/** Type contracts for the comment thread. */
export namespace StoryCommentsView {
	/** What a notice after a comment was sent says, by the code the redirect carries. */
	export type Notice =
		| "held"
		| "closed"
		| "limited"
		| "duplicate"
		| "spam"
		| "invalid"
		| "expired"
		| "failed";

	/**
	 * `published` is the thread every reader shares, which the edge caches; `reader` is the thread
	 * as one reader sees it, with their comments' controls and the form; `page` is the reader's
	 * thread as a page of its own. The first two are fragments the reading page frames.
	 */
	export type Part = "published" | "reader" | "page";

	/** The signed-in reader, as the form names them. */
	export interface Viewer {
		name: string;
		username: string;
		/** Where they change the name their comments show, at the identity provider. */
		profileHref: string;
	}

	/** Everything the thread renders. */
	export interface Model {
		/** Which part of the thread renders. */
		part: Part;
		/** The page title: the story's, or the chapter's under it. */
		title: string;
		/** The page the thread belongs to. */
		readingHref: string;
		/** Where new comments are sent. */
		action: string;
		/** The reader's version of this thread, which the published one's buttons load. */
		readerHref: string;
		/** The id of the field the cursor goes into when the reader's thread arrives. */
		focus: string | null;
		/** The comment brought into view, after the reader sent or changed it. */
		reveal: string | null;
		/** The comment whose reply form starts open. */
		replyTo: string | null;
		/** A comment that was not posted, back in the box it was written in. */
		draft: { parent: string | null; body: string } | null;
		/** One paragraph's thread: its anchor and its text now. */
		block: { anchor: string; text: string } | null;
		comments: Array<ThreadComment>;
		count: number;
		viewer: Viewer | null;
		/** Whether the story has stopped taking comments; existing ones stay readable. */
		closed: boolean;
		honeypot: Honeypot.Fields | null;
		/** The login action, returning to the comments. */
		loginAction: string;
		notice: Notice | null;
	}
}

/** What each notice says to the reader who sent the comment. */
const NOTICE_TEXT: Record<StoryCommentsView.Notice, string> = {
	held: "Thanks! Your comment is waiting for review and only you can see it until then.",
	closed: "This story is not taking new comments.",
	limited: "You are commenting faster than we allow. Wait a minute and send it again.",
	duplicate: "That exact comment was already posted.",
	spam: "Your comment looked like spam, so it was not posted.",
	invalid: "Your comment needs some text and must stay under 1,000 characters.",
	expired: "Comments can only be edited in the first 15 minutes.",
	failed: "Something went wrong and the comment was not saved. Try again.",
};

/** A comment's text in pieces: plain runs and `||spoiler||` runs, one array per paragraph. */
export function bodyParagraphs(body: string): Array<Array<{ text: string; spoiler: boolean }>> {
	return body.split(/\n{2,}/).map((paragraph) =>
		paragraph.split("||").flatMap((text, index, all) => {
			if (text === "") return [];
			let closed = index % 2 === 1 && index < all.length - 1;
			return [{ text: index % 2 === 1 && !closed ? `||${text}` : text, spoiler: closed }];
		}),
	);
}

/** A comment's text, with each spoiler hidden until it is focused or hovered. */
function CommentBody(handle: Handle<{ body: string }>) {
	return () => (
		<div class="comment-body">
			{bodyParagraphs(handle.props.body).map((pieces) => (
				<p>
					{pieces.map((piece) =>
						piece.spoiler ? (
							<button type="button" class="spoiler" title="Spoiler">
								{piece.text}
							</button>
						) : (
							piece.text
						),
					)}
				</p>
			))}
		</div>
	);
}

/** When a comment was written, as a date a reader reads at a glance. */
function CommentDate(handle: Handle<{ at: string; edited: string | null }>) {
	return () => (
		<span class="comment-date">
			<time datetime={handle.props.at}>
				{new Date(handle.props.at).toLocaleDateString("en", {
					month: "short",
					day: "numeric",
					year: "numeric",
				})}
			</time>
			{handle.props.edited ? " · edited" : null}
		</span>
	);
}

/** Props of {@link CommentForm}. */
interface CommentFormProps {
	model: StoryCommentsView.Model;
	/** The thread's top comment, which every reply in it joins. */
	parent?: string;
	/** The comment answered, a reply in the thread or its top comment. */
	answering?: ThreadComment;
}

/**
 * How many characters are left, which the page's script fills in and shows only near the limit,
 * so a long comment is cut by the writer rather than by the box.
 */
function CommentCounter() {
	return () => (
		<p class="comment-counter" data-max={COMMENT_MAX_LENGTH} aria-live="polite" hidden></p>
	);
}

/**
 * The form that writes a comment or a reply, with its honeypot fields and the paragraph it is
 * on. In a framed thread it sends through the frame, so only the thread reloads.
 */
function CommentForm(handle: Handle<CommentFormProps>) {
	return () => {
		let { model, parent, answering } = handle.props;
		if (model.honeypot === null) return null;
		let target = answering?.id ?? parent;
		let id = target ? `reply-${target}` : `comment-${model.block?.anchor ?? "end"}`;
		let mention =
			answering && answering.id !== parent && answering.author
				? `@${answering.author.username} `
				: undefined;
		let draft = model.draft?.parent === (target ?? null) ? model.draft.body : mention;
		return (
			<form method="post" action={model.action} class="comment-form">
				{model.part === "reader" ? (
					<CommentFormFrame busyLabel={parent ? "Posting reply…" : "Posting…"} />
				) : null}
				<HoneypotFields {...model.honeypot} />
				{model.block ? <input type="hidden" name="block" value={model.block.anchor} /> : null}
				{parent ? <input type="hidden" name="parent" value={parent} /> : null}
				{target && target !== parent ? (
					<input type="hidden" name="answering" value={target} />
				) : null}
				{model.part === "page" ? <input type="hidden" name="view" value="page" /> : null}
				<label for={`${id}-body`} class={answering?.author ? undefined : "comment-sr"}>
					{answering?.author ? (
						<>
							Replying to <strong>{answering.author.name}</strong>
						</>
					) : (
						"Your comment"
					)}
				</label>
				<textarea
					id={`${id}-body`}
					name="body"
					rows={parent ? 2 : 3}
					placeholder={answering?.author ? undefined : "Write a comment…"}
					maxlength={COMMENT_MAX_LENGTH}
					required
					defaultValue={draft}
				></textarea>
				<CommentCounter />
				{parent ? (
					<div class="comment-buttons">
						<button type="submit">Post reply</button>
						<button type="reset" class="comment-cancel" data-cancel>
							Cancel
						</button>
					</div>
				) : (
					<div class="comment-buttons">
						<button type="submit">Post comment</button>
						<button type="reset" class="comment-cancel comment-clear" data-clear>
							Clear
						</button>
						{model.viewer ? (
							<p class="comment-as">
								as <strong>{model.viewer.name}</strong> ·{" "}
								<a href={model.viewer.profileHref}>Edit name</a>
							</p>
						) : null}
					</div>
				)}
				<p class="comment-hint">{COMMENT_HINT}</p>
			</form>
		);
	};
}

/**
 * The forms that change a reader's own comment: edit in place while the window is open, and
 * delete always, confirmed in a dialog since it cannot be undone.
 */
function OwnActions(handle: Handle<{ comment: ThreadComment; model: StoryCommentsView.Model }>) {
	return () => {
		let { comment, model } = handle.props;
		let view = model.part === "page" ? <input type="hidden" name="view" value="page" /> : null;
		let framed = model.part === "reader";
		return (
			<>
				{comment.editable && comment.body !== null ? (
					<details class="comment-action">
						<summary aria-label="Edit comment" title="Edit comment"></summary>
						<form method="post" action={routes.storyComment.update.href({ id: comment.id })}>
							{framed ? <CommentFormFrame busyLabel="Saving…" /> : null}
							<input type="hidden" name="_method" value="PUT" />
							{view}
							<label class="comment-edit">
								<span class="comment-sr">Edit your comment</span>
								<textarea
									name="body"
									rows={4}
									maxlength={COMMENT_MAX_LENGTH}
									required
									defaultValue={comment.body}
								></textarea>
							</label>
							<CommentCounter />
							<div class="comment-buttons">
								<button type="submit">Save</button>
								<button type="reset" class="comment-cancel" data-cancel>
									Cancel
								</button>
							</div>
						</form>
					</details>
				) : null}
				<button
					type="button"
					class="comment-delete"
					commandfor={`delete-${comment.id}`}
					command="show-modal"
					aria-label="Delete comment"
					title="Delete comment"
				></button>
				<dialog id={`delete-${comment.id}`} class="comment-dialog" closedby="any">
					<form method="post" action={routes.storyComment.destroy.href({ id: comment.id })}>
						{framed ? <CommentFormFrame busyLabel="Deleting…" /> : null}
						<input type="hidden" name="_method" value="DELETE" />
						{view}
						<h3>Delete this comment?</h3>
						<p>This cannot be undone. If someone replied, the thread keeps their replies.</p>
						<div class="comment-buttons">
							<button type="submit" class="danger">
								Delete
							</button>
							<button
								type="button"
								class="comment-cancel"
								commandfor={`delete-${comment.id}`}
								command="close"
							>
								Cancel
							</button>
						</div>
					</form>
				</dialog>
			</>
		);
	};
}

/** Props of {@link CommentItem}. */
interface CommentItemProps {
	comment: ThreadComment;
	model: StoryCommentsView.Model;
	/** For a reply, the thread's top comment, which an answer to it joins. */
	root?: string;
}

/**
 * One comment with its replies and its reply form; an answer to a reply joins the same thread,
 * opening with the @name of whoever it answers. A deleted comment keeps
 * its place as `[deleted]` so its replies still read in order.
 */
function CommentItem(handle: Handle<CommentItemProps>) {
	return () => {
		let { comment, model, root } = handle.props;
		let open = !model.closed && comment.body !== null;
		let canReply = open && model.part !== "published" && model.viewer !== null;
		let published = open && model.part === "published";
		let classes = [
			"comment",
			comment.waiting ? "waiting" : "",
			comment.id === model.reveal ? "new" : "",
		];
		return (
			<li id={`comment-${comment.id}`} class={classes.filter(Boolean).join(" ")}>
				<article>
					{comment.author && comment.body !== null ? (
						<header>
							<div class="comment-byline">
								<img
									class="comment-avatar"
									src={comment.author.avatar}
									alt=""
									width={28}
									height={28}
								/>
								<strong>{comment.author.name}</strong>
								<span class="comment-username">@{comment.author.username}</span>
								{comment.isAuthor ? <span class="comment-badge">Author</span> : null}
								<CommentDate at={comment.createdAt} edited={comment.editedAt} />
								{comment.waiting ? (
									<span class="comment-badge waiting">Waiting for review</span>
								) : null}
							</div>
							{comment.waiting ? null : (
								<CommentLike
									comment={comment.id}
									action={routes.commentLike.href({ id: comment.id })}
									count={comment.likes}
									liked={comment.liked}
									personal={model.part !== "published"}
								/>
							)}
						</header>
					) : (
						<header>
							<span class="comment-deleted">[deleted]</span>
						</header>
					)}
					{comment.quote && model.block === null ? (
						<blockquote class="comment-quote">{comment.quote}</blockquote>
					) : null}
					{comment.body !== null ? <CommentBody body={comment.body} /> : null}
					{comment.waiting ? (
						<p class="comment-waiting-note">Only you can see this until it is approved.</p>
					) : null}
					{comment.own || canReply || published ? (
						<footer>
							{comment.own ? <OwnActions comment={comment} model={model} /> : null}
							{canReply ? (
								<details
									class="comment-reply"
									open={model.replyTo === comment.id}
									data-keep-open={model.replyTo === comment.id ? "" : undefined}
								>
									<summary>Reply</summary>
									<CommentForm model={model} parent={root ?? comment.id} answering={comment} />
								</details>
							) : null}
							{published ? (
								<CommentThreadOpen
									src={`${model.readerHref}&focus=reply:${comment.id}`}
									label="Reply"
									className="comment-reply-open"
								/>
							) : null}
						</footer>
					) : null}
				</article>
				{comment.replies.length > 0 ? (
					<ol class="comment-replies">
						{comment.replies.map((answer) => (
							<CommentItem key={answer.id} comment={answer} model={model} root={comment.id} />
						))}
					</ol>
				) : null}
			</li>
		);
	};
}

/** The id of a thread's "Sign in to comment" button, where the cursor goes for a signed-out reader. */
export function signInId(model: Pick<StoryCommentsView.Model, "block">): string {
	return `sign-in-${model.block?.anchor ?? "end"}`;
}

/** The end of the thread: the form, "Sign in to comment", or a note that comments are closed. */
function CommentFooter(handle: Handle<{ model: StoryCommentsView.Model }>) {
	return () => {
		let { model } = handle.props;
		if (model.closed) return <p class="comment-closed">Comments are closed.</p>;
		if (model.viewer === null) {
			return (
				<form method="post" action={model.loginAction} class="comment-sign-in">
					<p>Reading needs no account. To comment, sign in with your email.</p>
					<button type="submit" id={signInId(model)}>
						Sign in to comment
					</button>
				</form>
			);
		}
		return <CommentForm model={model} />;
	};
}

/** The thread itself, the part the reading page loads into its comment section or dialog. */
function CommentThread(handle: Handle<{ model: StoryCommentsView.Model }>) {
	return () => {
		let { model } = handle.props;
		let heading = model.block ? "Comments on this paragraph" : "Comments";
		/** The chapter's thread reads newest first under its box; a paragraph's reads like a chat. */
		let comments = model.block === null ? [...model.comments].reverse() : model.comments;
		let composer = (
			<div class="comment-composer">
				{model.part === "published" && !model.closed ? (
					<CommentComposeOpen src={`${model.readerHref}&focus=compose`} />
				) : null}
				{model.part === "published" && model.closed ? (
					<p class="comment-closed">Comments are closed.</p>
				) : null}
				{model.part === "published" ? null : <CommentFooter model={model} />}
			</div>
		);
		return (
			<section class="comment-thread" data-comment-thread aria-labelledby="comment-thread-title">
				<h2 id="comment-thread-title">
					{heading} {model.count > 0 ? <span class="comment-count">{model.count}</span> : null}
				</h2>
				{model.block ? <blockquote class="comment-quote">{model.block.text}</blockquote> : null}
				{model.notice ? (
					<p class="comment-notice" role="status">
						{NOTICE_TEXT[model.notice]}
					</p>
				) : null}
				{model.block === null ? composer : null}
				{model.comments.length === 0 ? null : (
					<ol class="comment-list">
						{comments.map((comment) => (
							<CommentItem key={comment.id} comment={comment} model={model} />
						))}
					</ol>
				)}
				{model.block === null ? null : composer}
				{model.block && model.part !== "page" ? (
					<ParagraphCount anchor={model.block.anchor} count={model.count} />
				) : null}
				{model.part === "published" ? (
					<CommentReader src={model.readerHref} signedIn={false} />
				) : null}
				{model.part === "reader" ? (
					<CommentReader src={null} signedIn={model.viewer !== null} />
				) : null}
				{model.part === "reader" && (model.focus || model.reveal) ? (
					<CommentFocus
						focus={model.focus ?? undefined}
						reveal={model.reveal ? `comment-${model.reveal}` : undefined}
					/>
				) : null}
			</section>
		);
	};
}

/**
 * Creates the thread renderer: a fragment for the reading page to frame, or a page of its own,
 * with a way back to what it is about, for a browser running no script.
 *
 * @returns A view function that renders from the thread model.
 */
export function StoryCommentsView() {
	return ({ model, assets }: { model: StoryCommentsView.Model; assets: DocumentAssets }) => {
		if (model.part !== "page") return <CommentThread model={model} />;
		return (
			<StoryShell assets={assets} title={`Comments · ${model.title}`} description={model.title}>
				<main class="comment-page">
					<p>
						<a href={model.readingHref}>← {model.title}</a>
					</p>
					<CommentThread model={model} />
				</main>
			</StoryShell>
		);
	};
}
