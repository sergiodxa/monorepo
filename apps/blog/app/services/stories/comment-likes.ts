/**
 * Liking a comment without an account: the reader is known only by a hash of their own per
 * chapter, and one network can bring a comment only so many likes, which leaves room for
 * everyone behind a shared address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { gte } from "remix/data-table";

import type { BlogModels } from "~/app/models";
import type { CommentLikes } from "~/app/models/story-comment-likes";
import type { StoryComment } from "~/app/models/story-comments";
import type { KudosReader } from "~/app/services/stories/kudos";

import { hashNetwork } from "~/app/services/stories/comments";
import { voterHashes } from "~/app/services/stories/kudos";

/** Likes one network can bring one comment: room for a school or a phone carrier's address. */
export const NETWORK_COMMENT_CAP = 30;

/** Likes one network can give across the site within a day. */
export const NETWORK_LIKES_DAY_CAP = 300;

/** The window {@link NETWORK_LIKES_DAY_CAP} counts over, in milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The hashes a reader's likes on one chapter's comments, or one story's own, are stored under.
 *
 * @param secret The key, held by the Worker.
 * @param comment Any comment on that chapter or story, or the pair of ids that names it.
 * @param reader Who is asking.
 */
export function likerHashes(
	secret: string,
	comment: Pick<StoryComment, "story_id" | "chapter_id">,
	reader: KudosReader,
): Promise<Array<string>> {
	return voterHashes(secret, `comment-likes:${comment.chapter_id ?? comment.story_id}`, reader);
}

/**
 * Likes a comment for a reader, the same however often it is asked.
 *
 * @param models The request's models.
 * @param like The comment, the reader's hashes for it, and their network.
 * @param secret The key the network is hashed with.
 * @param now The moment, stored with the like.
 * @returns The comment's likes now; `liked` is false when the network met a cap.
 */
export async function likeComment(
	models: BlogModels,
	like: { commentId: string; hashes: ReadonlyArray<string>; network: string },
	secret: string,
	now: Date,
): Promise<CommentLikes> {
	let likes = await models.storyCommentLikes.onComment(like.commentId, like.hashes);
	let [voter] = like.hashes;
	if (likes.liked || voter === undefined) return likes;

	let ip = await hashNetwork(secret, like.network, now);
	let dayAgo = new Date(now.getTime() - DAY_MS).toISOString();
	let [onComment, today] = await Promise.all([
		models.storyCommentLikes.query().where({ comment_id: like.commentId, ip_hash: ip }).count(),
		models.storyCommentLikes
			.query()
			.where({ ip_hash: ip })
			.where(gte("created_at", dayAgo))
			.count(),
	]);
	if (onComment >= NETWORK_COMMENT_CAP || today >= NETWORK_LIKES_DAY_CAP) return likes;

	await models.storyCommentLikes.give({
		comment_id: like.commentId,
		voter_hash: voter,
		ip_hash: ip,
		created_at: now.toISOString(),
	});
	return models.storyCommentLikes.onComment(like.commentId, like.hashes);
}
