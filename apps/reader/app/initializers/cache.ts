/**
 * The public edge-cache vocabulary for landings and docs: one tag for every page
 * that ships with the Worker, and a deploy-lifetime shared policy so anonymous
 * visitors hit the edge until a deploy or a purge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { policy } from "@sdxc/http/cache";
import { createTags } from "@sdxc/workers-cache";

/** Tags every cached public marketing or docs page carries. */
export const TAGS = createTags({
	/** Every landing and docs page that ships with the Worker. */
	bundle: () => "bundle",
});

/**
 * Lifetime for a page built from the deploy. Browsers revalidate immediately;
 * the edge keeps the anonymous copy until a deploy or a purge of {@link TAGS.bundle}.
 */
export const STATIC_PAGE = policy({
	visibility: "public",
	maxAge: 0,
	sMaxAge: "365 days",
	mustRevalidate: true,
}).toString();
