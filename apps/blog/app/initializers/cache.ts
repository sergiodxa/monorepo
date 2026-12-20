/**
 * The blog's edge cache vocabulary: the tags a public page is stored under and
 * the policy a handler declares. Both live here so a page and the CMS action
 * that invalidates it name the same tag, and so a lifetime changes in one place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PolicyOptions } from "@sdxc/http/cache";

import { createTags } from "@sdxc/workers-cache";

/**
 * Tags every cached public page carries. A post is tagged by the URL that serves
 * it rather than by its record id, because the id never appears in a public URL
 * and the CMS knows both.
 */
export const TAGS = createTags({
	post: (postType: string, postSlug: string) => `post:${postType}:${postSlug}`,
	postList: () => "posts",
	/** A story's pages: its index entry, its page, every chapter, its feed and its ebooks. */
	story: (slug: string) => `story:${slug}`,
	/** One chapter's page, which a save of its text alone retires without the others. */
	chapter: (id: string) => `chapter:${id}`,
	/** What gathers every chapter's text or length: the story page, its feed and its ebooks. */
	storyIndex: (slug: string) => `story-index:${slug}`,
	/** A story's or a chapter's published comments: its threads and its paragraph counts. */
	comments: (subjectId: string) => `comments:${subjectId}`,
	sponsors: () => "sponsors",
	/** A standalone page's card, keyed by its path so a deploy replaces only that image. */
	page: (path: string) => `page:${path === "/" ? "index" : path.replace(/^\//, "")}`,
});

/**
 * Lifetime for a public page. `max-age=0` keeps browsers revalidating, so a reader
 * never holds a copy the CMS can no longer reach, while `s-maxage` lets the edge
 * keep it for the life of a deploy until a write purges its tag.
 */
export const PUBLIC_PAGE = "public, max-age=0, s-maxage=31536000, must-revalidate";

/**
 * Lifetime for published comments, which a change to them purges by tag. The edge keeps them a
 * day at most, so a commenter's new name or picture shows within a day without a comment.
 */
export const PUBLISHED_COMMENTS = "public, max-age=0, s-maxage=86400, must-revalidate";

/**
 * Lifetime for a page built from code alone, which only a deploy or a manual purge
 * retires. The edge may keep it a year; a new deploy starts on an empty cache for
 * URLs that ship with the Worker, and the CMS purge clears the rest.
 */
export const STATIC_PAGE = "public, max-age=0, s-maxage=31536000, must-revalidate";

/**
 * Lifetime for the ActivityStreams representation of a URL that also serves HTML, such as
 * a post or the home page. `private` keeps it out of the edge cache, so only the HTML
 * variant is ever stored under that URL and a browser can never be served the JSON.
 */
export const NEGOTIATED_ACTIVITY: PolicyOptions = { visibility: "private", maxAge: "5 minutes" };
