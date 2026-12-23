/**
 * Readers' comments on stories and chapters: which comments a thread shows to whom, and posting,
 * editing, deleting and moderating one. A held comment shows to its own commenter and the
 * moderation queue only; a deleted one with replies keeps its place as `[deleted]`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { hmac, Hex, sha256 } from "@sdxc/crypto";
import { CloudflareAdapter } from "@sdxc/rate-limit";
import { failure, isFailure, success } from "@sdxc/result";
import { inList } from "remix/data-table";

import type { BlogModels } from "~/app/models";
import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { CommentSubject, StoryComment } from "~/app/models/story-comments";
import type { HoldReason } from "~/app/services/stories/comment-moderation";
import type { SelectUser } from "~/database/schema";

import { isAbusive } from "~/app/services/stories/comment-language";
import {
	assessComment,
	BURST_WINDOW_MS,
	containsContact,
	decideComment,
	duplicateKey,
	DUPLICATE_WINDOW_MS,
	EDIT_WINDOW_MS,
	normalizeBody,
	withinCommentLimits,
} from "~/app/services/stories/comment-moderation";
import { readableStory } from "~/app/services/stories/reading";
import { blockAnchor, paragraphsOf, textOf } from "~/resources/components/stories/story-block";

/** The longest paragraph text a comment keeps as its quote. */
const QUOTE_MAX_LENGTH = 600;

/** A comment as a thread shows it to one reader. */
export interface ThreadComment {
	id: string;
	/** Who wrote it; `null` once deleted or once its account is gone. */
	author: { name: string; username: string; avatar: string } | null;
	/** Written by an admin, which earns the "Author" badge. */
	isAuthor: boolean;
	/** The text, or `null` for `[deleted]`. */
	body: string | null;
	/** The paragraph a comment was left on, as it read then, when the paragraph is gone. */
	quote: string | null;
	/** Waiting for review, which only its own commenter sees. */
	waiting: boolean;
	/** Written by the reader looking. */
	own: boolean;
	/** The reader looking can still edit it. */
	editable: boolean;
	/** How many readers liked it. */
	likes: number;
	/** The reader looking is one of them. */
	liked: boolean;
	createdAt: string;
	editedAt: string | null;
	replies: Array<ThreadComment>;
}

/** Who is reading a thread. */
export interface Viewer {
	user: SelectUser | null;
	/** The hashes their likes on this chapter or story are stored under. */
	hashes: ReadonlyArray<string>;
}

/** A story readers can open, with the chapter a comment is on when it is on one. */
export interface CommentTarget {
	story: Story;
	chapter: Chapter | null;
}

/**
 * The story at `slug` and, with `number`, its chapter, when readers can open them now; `null`
 * for a draft, an unpublished or scheduled chapter, or an unknown one.
 *
 * @param models The request's models.
 * @param slug The story's slug.
 * @param number The chapter's number, for a chapter's comments.
 * @param now The moment that decides what is out.
 */
export async function commentTarget(
	models: BlogModels,
	slug: string,
	number: number | null,
	now: string,
): Promise<CommentTarget | null> {
	let story = await readableStory(models, slug, now);
	if (story === null) return null;
	if (number === null) return { story, chapter: null };
	let chapter = await models.chapters.readable(story.id, now).where({ number }).first();
	return chapter === null ? null : { story, chapter };
}

/**
 * The block of a chapter whose page anchor is `anchor` (`p-…`), the address the reading page
 * gives each paragraph; `null` when the chapter has no such block.
 *
 * @param models The request's models.
 * @param chapterId The chapter.
 * @param anchor The block's anchor on the page.
 */
export async function blockByAnchor(models: BlogModels, chapterId: string, anchor: string) {
	let blocks = await models.chapterBlocks.inChapter(chapterId);
	return blocks.find((block) => blockAnchor(block.id) === anchor) ?? null;
}

/**
 * A paragraph's text as a comment keeps it: plain words, without the Markdown, cut to a length
 * that keeps the thread readable.
 *
 * @param markdown The block's Markdown.
 */
export function quoteOf(markdown: string): string {
	let text = paragraphsOf(markdown)
		.map((pieces) => textOf(pieces).trim())
		.filter(Boolean)
		.join("\n\n");
	return text.length > QUOTE_MAX_LENGTH
		? `${text.slice(0, QUOTE_MAX_LENGTH - 1).trimEnd()}…`
		: text;
}

/**
 * The subject a thread hangs from.
 *
 * @param target The story and chapter.
 * @param blockId The paragraph, for a paragraph's thread.
 */
export function subjectOf(target: CommentTarget, blockId: string | null = null): CommentSubject {
	if (target.chapter === null) return { type: "story", storyId: target.story.id };
	return { type: "chapter", storyId: target.story.id, chapterId: target.chapter.id, blockId };
}

/**
 * Whether `writer` can still edit their own `comment` at `now`: a reader within fifteen minutes
 * of posting, so what others replied to stays put, and the site's author at any time. Either
 * way only while it is published or waiting.
 */
export function canEdit(comment: StoryComment, writer: SelectUser, now: Date): boolean {
	if (comment.status !== "published" && comment.status !== "pending") return false;
	if (writer.role === "admin") return true;
	return now.getTime() - Date.parse(comment.created_at) <= EDIT_WINDOW_MS;
}

/**
 * A thread as one reader sees it: published comments, their own held ones marked waiting, and
 * a deleted comment as `[deleted]` only while a reply it has still shows.
 *
 * @param models The request's models.
 * @param subject What the thread hangs from.
 * @param viewer Who is reading.
 * @param now The moment that closes the edit window.
 */
export async function loadThread(
	models: BlogModels,
	subject: CommentSubject,
	viewer: Viewer,
	now: Date,
): Promise<Array<ThreadComment>> {
	let [rows, likes] = await Promise.all([
		models.storyComments.inThread(subject),
		models.storyCommentLikes.onSubject(subject, viewer.hashes),
	]);
	let userIds = [...new Set(rows.flatMap((row) => (row.user_id ? [row.user_id] : [])))];
	let users =
		userIds.length === 0 ? [] : await models.users.query().where(inList("id", userIds)).all();
	let people = new Map(users.map((user) => [user.id, user]));
	let viewerId = viewer.user?.id ?? null;

	let shape = (row: StoryComment): ThreadComment | null => {
		let own = viewerId !== null && row.user_id === viewerId;
		if (row.status === "pending" && !own) return null;
		let person = row.user_id ? people.get(row.user_id) : undefined;
		let gone = row.status === "deleted" || person === undefined;
		return {
			id: row.id,
			author:
				row.status === "deleted" || person === undefined
					? null
					: { name: person.display_name, username: person.username, avatar: person.avatar },
			isAuthor: !gone && row.is_author,
			body: gone ? null : row.body,
			quote: gone ? null : row.quote,
			waiting: row.status === "pending",
			own: own && !gone,
			editable: own && !gone && viewer.user !== null && canEdit(row, viewer.user, now),
			likes: likes.get(row.id)?.count ?? 0,
			liked: likes.get(row.id)?.liked ?? false,
			createdAt: row.created_at,
			editedAt: gone ? null : row.edited_at,
			replies: [],
		};
	};

	let top: Array<ThreadComment> = [];
	let byId = new Map<string, ThreadComment>();
	for (let row of rows.filter((row) => row.parent_id === null)) {
		let comment = shape(row);
		if (comment === null) continue;
		byId.set(row.id, comment);
		top.push(comment);
	}
	for (let row of rows.filter((row) => row.parent_id !== null)) {
		let parent = byId.get(row.parent_id!);
		let reply = shape(row);
		if (parent === undefined || reply === null || reply.body === null) continue;
		parent.replies.push(reply);
	}
	return top.filter((comment) => comment.body !== null || comment.replies.length > 0);
}

/** How many comments a thread shows, replies included, `[deleted]` ones aside. */
export function countShown(thread: ReadonlyArray<ThreadComment>): number {
	return thread.reduce(
		(sum, comment) => sum + (comment.body === null ? 0 : 1) + countShown(comment.replies),
		0,
	);
}

/** What is known about the request a comment arrives in. */
export interface CommentRequest {
	user: SelectUser;
	/** The client's network (an IPv4 address or IPv6 `/64`), or `unknown`. */
	network: string;
	ip?: string;
	userAgent?: string;
	/** When the form was rendered, as its honeypot token signed it. */
	renderedAt?: Date;
	/** The key client networks are hashed under; rotated by month. */
	secret: string;
}

/** A new comment, as the form sends it once its paragraph and parent are resolved. */
export interface NewComment {
	target: CommentTarget;
	body: string;
	/** The paragraph's block, for a comment on a paragraph. */
	block: { id: string; markdown: string } | null;
	/** The comment replied to, for a reply. */
	parentId: string | null;
}

/** What became of a comment sent: stored and shown or waiting, turned away and why, or not stored. */
export type PostOutcome =
	| { kind: "published"; comment: StoryComment }
	| { kind: "held"; comment: StoryComment }
	| { kind: "refused"; reason: "closed" | "limited" | "duplicate" | "spam" | "parent" }
	| { kind: "failed"; error: Error };

/** The rate limiter bindings comments spend, one per budget scope. */
export interface CommentLimiters {
	commenter?: RateLimit;
	network?: RateLimit;
}

/**
 * The client network as stored: an HMAC under this month's key, so a month later the same
 * network hashes differently and no raw address is ever kept.
 *
 * @param secret The key, held by the Worker.
 * @param network The client's network.
 * @param now The moment, whose month picks the key.
 */
export async function hashNetwork(secret: string, network: string, now: Date): Promise<string> {
	let month = now.toISOString().slice(0, 7);
	let signed = await hmac.sign(`comments:${month}:${secret}`, network);
	return isFailure(signed) ? "unknown" : Hex.encode(signed.data);
}

/**
 * Posts a comment through every moderation layer: the story must take comments, a reply must
 * answer a top-level comment on the same subject, the sender's budgets must hold, and the
 * moderation decision stores it published or held, or turns it away.
 *
 * @param models The request's models.
 * @param limiters The bindings that count bursts; a missing one counts nothing.
 * @param comment The comment.
 * @param request Who sends it, and from where.
 */
export async function postComment(
	models: BlogModels,
	limiters: CommentLimiters,
	comment: NewComment,
	request: CommentRequest,
): Promise<PostOutcome> {
	let { target } = comment;
	if (target.story.comments === "closed") return { kind: "refused", reason: "closed" };
	let author = request.user.role === "admin";
	let now = new Date();

	let parent = comment.parentId ? await models.storyComments.find(comment.parentId) : null;
	if (comment.parentId !== null && !isRepliable(parent, target, request.user.id)) {
		return { kind: "refused", reason: "parent" };
	}
	let blockId = parent ? parent.block_id : (comment.block?.id ?? null);
	let subject = subjectOf(target, blockId);

	let network = await hashNetwork(request.secret, request.network, now);
	if (!author) {
		let allowed = await withinCommentLimits(
			(limit) => {
				let binding = limiters[limit.scope];
				return binding
					? new CloudflareAdapter(binding, { limit: limit.limit, window: "1 minute" })
					: null;
			},
			{ userId: request.user.id, network },
		);
		if (!allowed) return { kind: "refused", reason: "limited" };
	}

	let body = normalizeBody(comment.body);
	let bodyHash = await hashBody(body);
	let since = (ms: number) => new Date(now.getTime() - ms).toISOString();
	let [duplicate, pending, recent, trust, assessment] = await Promise.all([
		models.storyComments.postedSince(bodyHash, since(DUPLICATE_WINDOW_MS)),
		models.storyComments.query().where({ status: "pending" }).count(),
		models.storyComments.receivedSince(since(BURST_WINDOW_MS)),
		models.storyCommenters.trustOf(request.user.id),
		assessComment(
			body,
			{
				name: request.user.display_name,
				email: request.user.email,
				ip: request.ip,
				userAgent: request.userAgent,
			},
			request.renderedAt,
		),
	]);
	let decision = decideComment({
		author,
		trust,
		verdict: assessment.verdict,
		abusive: isAbusive(body),
		contact: containsContact(body),
		duplicate,
		pending,
		recent,
	});
	if (decision.outcome === "refuse") return { kind: "refused", reason: decision.reason };

	let quote = parent === null && comment.block ? quoteOf(comment.block.markdown) : null;
	let created = await models.storyComments.create({
		subject_type: subject.type,
		story_id: target.story.id,
		chapter_id: target.chapter?.id ?? null,
		block_id: blockId,
		parent_id: parent?.id ?? null,
		user_id: request.user.id,
		is_author: author,
		body,
		body_hash: bodyHash,
		quote,
		status: decision.outcome === "publish" ? "published" : "pending",
		review_reason: decision.outcome === "hold" ? decision.reason : null,
		spam_score: assessment.score,
		spam_signals: JSON.stringify(assessment.signals),
		ip_hash: network,
	});
	if (isFailure(created)) return { kind: "failed", error: created.error };
	return decision.outcome === "publish"
		? { kind: "published", comment: created.data }
		: { kind: "held", comment: created.data };
}

/**
 * Whether `parent` takes a reply from `userId`: a top-level comment on the same story and
 * chapter that its reader can see, published or their own held one.
 */
function isRepliable(
	parent: StoryComment | null,
	target: CommentTarget,
	userId: string,
): parent is StoryComment {
	if (parent === null || parent.parent_id !== null) return false;
	if (parent.story_id !== target.story.id) return false;
	if (parent.chapter_id !== (target.chapter?.id ?? null)) return false;
	return (
		parent.status === "published" || (parent.status === "pending" && parent.user_id === userId)
	);
}

/** SHA-256 of a body's duplicate key, as hex. */
async function hashBody(body: string): Promise<string> {
	let digest = await sha256(duplicateKey(body));
	return isFailure(digest) ? duplicateKey(body) : Hex.encode(digest.data);
}

/** Why a reader's change to their own comment did not happen. */
export class CommentChangeError extends Error {
	override name = "CommentChangeError";

	/** @param reason `missing` for no such comment of theirs, `expired` past the edit window. */
	constructor(public reason: "missing" | "expired") {
		super(`Comment not changed: ${reason}`);
	}
}

/** Why an edit that moderation flags goes back to review: abuse, contact details, or spam doubts. */
function editReason(abusive: boolean, contact: boolean): HoldReason {
	if (abusive) return "abuse";
	return contact ? "contact" : "unsure";
}

/**
 * Replaces the text of a person's own comment while {@link canEdit} allows it. The new text goes
 * through the content checks again, so an edit that adds a link or a slur waits for review.
 *
 * @param models The request's models.
 * @param id The comment.
 * @param user The reader editing.
 * @param text The new text.
 * @returns The comment as saved.
 */
export async function editComment(
	models: BlogModels,
	id: string,
	user: SelectUser,
	text: string,
): Promise<Result<StoryComment, CommentChangeError>> {
	let comment = await models.storyComments.find(id);
	if (comment === null || comment.user_id !== user.id) {
		return failure(new CommentChangeError("missing"));
	}
	let now = new Date();
	if (!canEdit(comment, user, now)) return failure(new CommentChangeError("expired"));

	let body = normalizeBody(text);
	let author = user.role === "admin";
	let assessment = await assessComment(
		body,
		{ name: user.display_name, email: user.email },
		undefined,
	);
	let contact = containsContact(body);
	let abusive = isAbusive(body);
	let flagged = !author && (abusive || contact || assessment.verdict !== "ham");
	let saved = await models.storyComments.update(comment.id, {
		body,
		body_hash: await hashBody(body),
		edited_at: now.toISOString(),
		status: flagged ? "pending" : comment.status,
		review_reason: flagged ? editReason(abusive, contact) : comment.review_reason,
		spam_score: assessment.score,
	});
	if (isFailure(saved)) return failure(new CommentChangeError("missing"));
	return success(saved.data);
}

/**
 * Deletes a comment: one with replies stays in its place as `[deleted]`, with its text gone;
 * one without goes entirely. Its writer or a moderator may delete it at any time.
 *
 * @param models The request's models.
 * @param id The comment.
 * @param user Who deletes it.
 * @param moderator Whether they may delete anyone's comment.
 */
export async function deleteComment(
	models: BlogModels,
	id: string,
	user: SelectUser,
	moderator: boolean,
): Promise<Result<void, CommentChangeError>> {
	let comment = await models.storyComments.find(id);
	if (comment === null || (!moderator && comment.user_id !== user.id)) {
		return failure(new CommentChangeError("missing"));
	}
	if (await models.storyComments.hasReplies(comment.id)) {
		await models.storyComments.update(comment.id, { status: "deleted", body: "", quote: null });
	} else {
		await models.storyComments.delete(comment.id);
	}
	return success(undefined);
}

/** A moderator's decision about one comment. */
export type ModerationAction = "approve" | "hide" | "spam";

/**
 * Applies a moderator's decision. Approving a held comment publishes it and counts toward its
 * commenter's trust; marking spam drops the commenter back to `new`.
 *
 * @param models The request's models.
 * @param id The comment.
 * @param action The decision.
 * @returns Whether the comment existed.
 */
export async function moderateComment(
	models: BlogModels,
	id: string,
	action: ModerationAction,
): Promise<boolean> {
	let comment = await models.storyComments.find(id);
	if (comment === null || comment.status === "deleted") return false;
	let status = { approve: "published", hide: "hidden", spam: "spam" } as const;
	await models.storyComments.update(comment.id, {
		status: status[action],
		review_reason: action === "approve" ? null : comment.review_reason,
	});
	if (comment.user_id !== null && action === "approve" && comment.status !== "published") {
		await models.storyCommenters.recordApproval(comment.user_id);
	}
	if (comment.user_id !== null && action === "spam") {
		await models.storyCommenters.recordSpam(comment.user_id);
	}
	return true;
}
