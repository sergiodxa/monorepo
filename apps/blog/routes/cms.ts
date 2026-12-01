/**
 * Route definitions for the blog CMS: the dashboard endpoint plus RESTful resource routes
 * for articles, chapters, tutorials, notes, TILs, bookmarks, glossary, releases, redirects,
 * and the Webmention moderation queue.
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
	/** A story's chapters, each numbered within the story topic it names. */
	chapters: resources("/chapters", { exclude: ["show"] }),
	tutorials: resources("/tutorials", { exclude: ["show"] }),
	notes: resources("/notes", { exclude: ["show"] }),
	tils: resources("/til", { exclude: ["show"] }),
	bookmarks: resources("/bookmarks", { exclude: ["show"] }),
	glossary: resources("/glossary", { exclude: ["show"] }),
	/** The weekly job writes every releases post, so the CMS edits and deletes them only. */
	releases: resources("/releases", { only: ["index", "edit", "update", "destroy"] }),
	/** Saved searches; a kind's topic edits its title and description only, and stays. */
	topics: resources("/topics", { exclude: ["show"] }),
	redirects: resources("/redirects", { only: ["index", "new", "create", "destroy"] }),
	webmentions: resources("/webmentions", { only: ["index", "update"] }),
	/** The AniList and Apple Music snapshots: their state, a manual sync, and Apple's grant. */
	integrations: route("/integrations", {
		index: get("/"),
		sync: post("/sync"),
		appleMusicToken: post("/apple-music/token"),
		appleMusicPlaylists: post("/apple-music/playlists"),
	}),
});
