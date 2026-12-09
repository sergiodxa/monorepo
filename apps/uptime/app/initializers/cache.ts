/**
 * The public edge-cache vocabulary: tags a shared page carries and the policies a
 * handler declares. Landings and docs keep one copy for the life of a deploy; a
 * status page is shorter-lived and purgeable when its configuration changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { policy } from "@sdxc/http/cache";
import { createTags } from "@sdxc/workers-cache";

/**
 * Tags every cached public page carries. A status page is keyed by the public slug
 * in its URL, which is what the team edit form and the public controller both know.
 */
export const TAGS = createTags({
	/** Every marketing, docs and legal page that ships with the Worker. */
	bundle: () => "bundle",
	/** One public status page, purged when that page's configuration is saved or deleted. */
	statusPage: (slug: string) => `status-page:${slug}`,
});

/**
 * Lifetime for a page built from the deploy (landings, docs, legal). Browsers
 * revalidate immediately; the edge keeps the anonymous copy until a deploy or a
 * purge of {@link TAGS.bundle}.
 */
export const STATIC_PAGE = policy({
	visibility: "public",
	maxAge: 0,
	sMaxAge: "365 days",
	mustRevalidate: true,
}).toString();

/**
 * Lifetime for a public status page. Matches the render window behind the page so
 * monitor changes appear within a minute, while a configuration write purges the
 * tag immediately.
 */
export const STATUS_PAGE = policy({
	visibility: "public",
	maxAge: "1 minute",
	staleWhileRevalidate: "5 minutes",
}).toString();
