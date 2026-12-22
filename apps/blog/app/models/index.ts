/**
 * The blog's models, bound per request and per job as `ctx.models`. Each entry imports its
 * module on first use, so an invocation evaluates only the models it touches, the way routes
 * load only the controllers a request reaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BoundRegistry } from "@sdxc/data-model";

import { createModels } from "@sdxc/data-model";

/** The blog's models; `sdxc make model <name>` registers one here. */
const registry = createModels({
	users: () => import("./users"),
	webmentions: () => import("./webmentions"),
	webmentionDomains: () => import("./webmention-domains"),
	webmentionSends: () => import("./webmention-sends"),
	bookmarks: () => import("./bookmarks"),
	posts: () => import("./posts"),
	articles: () => import("./articles"),
	tutorials: () => import("./tutorials"),
	likes: () => import("./likes"),
	glossary: () => import("./glossary"),
	topics: () => import("./topics"),
	releases: () => import("./releases"),
	notes: () => import("./notes"),
	tils: () => import("./tils"),
	stories: () => import("./stories"),
	storyParts: () => import("./story-parts"),
	chapters: () => import("./chapters"),
	storyCharacters: () => import("./story-characters"),
	chapterBlocks: () => import("./chapter-blocks"),
	storyImages: () => import("./story-images"),
	storyChapterReads: () => import("./story-chapter-reads"),
	storyComments: () => import("./story-comments"),
	storyCommentLikes: () => import("./story-comment-likes"),
	storyCommenters: () => import("./story-commenters"),
	storyKudos: () => import("./story-kudos"),
	followers: () => import("./followers"),
});

/** The registry bound to one request or job, for code handed `ctx.models`. */
export type BlogModels = BoundRegistry<typeof registry>;

export default registry;
