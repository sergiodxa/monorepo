/**
 * Route definitions for the blog CMS: the dashboard endpoint plus RESTful resource routes
 * for articles, tutorials, notes, TILs, bookmarks, glossary, releases, redirects, and the
 * Webmention moderation queue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { get, post, resources, route } from "remix/routes";

/**
 * Typed CMS endpoint helpers; each resource is narrowed to the actions its
 * editorial flow exposes.
 */
export default route({
	dashboard: get("/"),
	purgeCache: post("/cache/purge"),
	articles: resources("/articles", { exclude: ["show"] }),
	tutorials: resources("/tutorials", { exclude: ["show"] }),
	notes: resources("/notes", { exclude: ["show"] }),
	tils: resources("/til", { exclude: ["show"] }),
	bookmarks: resources("/bookmarks", { exclude: ["show"] }),
	glossary: resources("/glossary", { exclude: ["show"] }),
	/** The weekly job writes every releases post, so the CMS edits and deletes them only. */
	releases: resources("/releases", { only: ["index", "edit", "update", "destroy"] }),
	/** Saved searches; a kind's topic edits its title and description only, and stays. */
	topics: resources("/topics", { exclude: ["show"] }),
	stories: resources("/stories", { only: ["index", "new", "create", "edit", "update"] }),
	/** Uploads a story's cover, which the story needs before it is published. */
	storyCover: post("/stories/:id/cover"),
	/** Publishes a story's drafts up to a chapter, now or at a later time. */
	storyPublish: post("/stories/:id/publish"),
	chapters: resources("/stories/:storyId/chapters", { only: ["new", "create", "edit", "update"] }),
	/** A chapter as readers will see it, drafts included. */
	chapterPreview: get("/stories/:storyId/chapters/:id/preview"),
	/** A story's cast; saving a character's profile marks it reviewed. */
	characters: resources("/stories/:storyId/characters", { only: ["index", "edit", "update"] }),
	/** Uploads a character's profile picture, shown on their card. */
	characterImage: post("/stories/:storyId/characters/:id/image"),
	/** Uploads a chapter's wide image. */
	chapterImage: post("/stories/:storyId/chapters/:id/image"),
	redirects: resources("/redirects", { only: ["index", "new", "create", "destroy"] }),
	/** Everyone who signed in, to read only: people change their own details at the provider. */
	users: resources("/users", { only: ["index"] }),
	webmentions: resources("/webmentions", { only: ["index", "update"] }),
	/** Readers' comments on stories and chapters: the moderation queue and its decisions. */
	comments: resources("/comments", { only: ["index", "update", "destroy"] }),
});
