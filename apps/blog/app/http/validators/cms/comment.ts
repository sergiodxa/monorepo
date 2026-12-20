/**
 * Validation for the comment moderation screen: the queue a moderator is looking at and the
 * decision a moderation form submits for one comment.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defaulted, enum_, object } from "remix/data-schema";

/** The queues a moderator can open, in the order the tabs show them. */
export const COMMENT_QUEUES = ["pending", "published", "hidden", "spam"] as const;

/** The queue shown; anything missing or unknown shows what awaits review. */
export const CommentQueueSchema = object({
	status: defaulted(enum_(COMMENT_QUEUES), "pending"),
});

/** A decision about one comment, with the queue to return to. */
export const CommentDecisionSchema = object({
	decision: enum_(["approve", "hide", "spam"]),
	status: defaulted(enum_(COMMENT_QUEUES), "pending"),
});
