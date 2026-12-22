/**
 * Validates what readers send to comment threads: a new comment, an edit, and the thread's own
 * query. The body is trimmed and capped before anything stores it, and a paragraph is named by
 * the anchor the reading page gives it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defaulted, enum_, object, optional, string } from "remix/data-schema";

import { COMMENT_MAX_LENGTH } from "~/app/services/stories/comment-moderation";

/** A comment's text: something besides spaces, and at most {@link COMMENT_MAX_LENGTH} characters. */
const BODY = string()
	.transform((value) => value.trim())
	.refine((value) => value.length > 0, "Write something first")
	.refine(
		(value) => value.length <= COMMENT_MAX_LENGTH,
		`Keep it under ${COMMENT_MAX_LENGTH} characters`,
	);

/** A paragraph's anchor on the reading page, such as `p-3kq9`. */
const ANCHOR = string().refine((value) => /^p-[a-z0-9]{1,16}$/.test(value), "Unknown paragraph");

/** What a reader's thread puts the cursor in: the new comment's box, or one comment's reply. */
const FOCUS = string().refine(
	(value) => value === "compose" || /^reply:[0-9a-f-]{36}$/.test(value),
	"Unknown focus",
);

/** A comment's id, which the reader's thread brings into view after a write. */
const COMMENT_ID = string().refine((value) => /^[0-9a-f-]{36}$/.test(value), "Unknown comment");

/**
 * Where the reader is writing from: `page` when the thread is its own page, as without script,
 * so the answer lands back on it rather than on the reading page.
 */
const VIEW = defaulted(enum_(["page", "reading"]), "reading");

/** A new comment: its text, and the paragraph it is on or the comment it answers. */
export const NewCommentSchema = object({
	body: BODY,
	block: optional(ANCHOR),
	parent: optional(string()),
	view: VIEW,
});

/** A reader's edit of their own comment, or its deletion, which sends no body. */
export const CommentChangeSchema = object({
	body: optional(BODY),
	view: VIEW,
});

/** A tap on a comment's heart: the state the reader wants, so a repeated send changes nothing. */
export const CommentLikeSchema = object({ like: enum_(["give", "remove"]) });

/** The choice on the page behind an email's stop link. */
export const ReplyEmailsSchema = object({ replies: enum_(["on", "off"]) });

/** What the moderation layers can say back about a comment sent. */
export const COMMENT_NOTICES = [
	"held",
	"closed",
	"limited",
	"duplicate",
	"spam",
	"invalid",
	"expired",
	"failed",
] as const;

/**
 * A thread's query: one paragraph's thread, the fragment alone, and a notice to show. With the
 * fragment, `you` asks for the thread as this reader sees it, with `focus` and `comment` naming
 * where the cursor goes and which comment comes into view.
 */
export const CommentThreadQuerySchema = object({
	block: optional(ANCHOR),
	frame: optional(string()),
	you: optional(string()),
	notice: optional(enum_(COMMENT_NOTICES)),
	focus: optional(FOCUS),
	comment: optional(COMMENT_ID),
});
