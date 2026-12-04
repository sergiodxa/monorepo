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
	notebooks: () => import("./notebooks"),
	stories: () => import("./stories"),
	projects: () => import("./projects"),
	series: () => import("./series"),
	chapters: () => import("./chapters"),
	releases: () => import("./releases"),
	notes: () => import("./notes"),
	tils: () => import("./tils"),
});

/** The registry bound to one request or job, for code handed `ctx.models`. */
export type BlogModels = BoundRegistry<typeof registry>;

export default registry;
