/**
 * Comment threads for the stories of the fiction pages: the model of a chapter's thread as a
 * signed-in reader gets it, from which each state changes what it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StoryCommentsView } from "~/resources/views/stories/comments";

import { STORY_HONEYPOT } from "~/app/test/stories";
import { COMMENTS, STORY } from "~/app/test/story-fiction";

/** Where the chapter of the stories is read. */
export const CHAPTER_HREF = "/stories/the-lamp-keepers-apprentice/2-two-stairs";

/** The address of the chapter's thread. */
export const THREAD_HREF = `${CHAPTER_HREF}/comments`;

/**
 * A chapter's thread as a signed-in reader's frame loads it.
 *
 * @param changes What the state being shown changes.
 */
export function thread(changes: Partial<StoryCommentsView.Model> = {}): StoryCommentsView.Model {
	let comments = changes.comments ?? COMMENTS;
	return {
		part: "reader",
		title: `Two Stairs · ${STORY.title}`,
		readingHref: CHAPTER_HREF,
		action: THREAD_HREF,
		readerHref: `${THREAD_HREF}?frame&you`,
		focus: null,
		reveal: null,
		replyTo: null,
		draft: null,
		block: null,
		comments,
		count: comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0),
		viewer: {
			name: "Ada Lovelace",
			username: "ada",
			profileHref: "https://auth.example.com/profile",
		},
		closed: false,
		honeypot: STORY_HONEYPOT,
		loginAction: "/auth/login",
		notice: null,
		...changes,
	};
}
