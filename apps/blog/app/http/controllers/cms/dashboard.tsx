/**
 * HTTP action for the CMS dashboard. It resolves aggregate counts of articles, tutorials,
 * bookmarks, and glossary terms in parallel from the repository layer and renders the
 * dashboard view with those stats.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";

import { readCMSShell } from "~/app/http/middleware/cms-shell";
import { CMSDashboardView } from "~/resources/views/cms/dashboard";

/**
 * The four content counters resolve in parallel, so the landing page costs a single round
 * of queries.
 * @param ctx Request context carrying the database the counters are read from.
 * @returns HTML response for the dashboard with aggregate counters.
 */
export default async function dashboard(ctx: AppContext) {
	let [articles, tutorials, likes, glossary] = await Promise.all([
		ctx.models.articles.query().count(),
		ctx.models.tutorials.query().count(),
		ctx.models.likes.query().count(),
		ctx.models.glossary.query().count(),
	]);

	let shell = readCMSShell();

	return ctx.render(CMSDashboardView, {
		stats: { articles, likes, tutorials, glossary },
		queues: {
			webmentions: shell?.pendingWebmentions ?? 0,
			bookmarks: shell?.openBookmarkFlags ?? 0,
		},
		purgeResult: readPurgeResult(ctx.url),
	});
}

/**
 * Reads the outcome the purge action redirected back with. Anything else in the
 * parameter renders no banner, so a hand-edited URL cannot claim the cache
 * cleared when nothing ran.
 *
 * @param url The current request URL.
 * @returns The reported outcome, or `undefined` when there was no purge.
 */
function readPurgeResult(url: URL): CMSDashboardView.PurgeResult | undefined {
	let value = url.searchParams.get("purge");
	if (value === "ok" || value === "failed") return value;
	return undefined;
}
