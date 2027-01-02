/**
 * `GET /frames/latest-release`, `/frames/sponsors`, `/frames/sponsor-roster`,
 * `/frames/past-sponsors` and `/frames/changelog` — the regions that read KV, served as
 * fragments a lazy frame loads after the page HTML. The page itself stays a file of the deploy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { siteCache } from "~/app/initializers/cache";
import { parseNotes, readChangelog } from "~/app/services/changelog";
import { readStoredSponsors } from "~/app/services/sponsors";
import ReleasePin from "~/resources/components/release-pin";
import { CurrentSponsors, PastSponsors } from "~/resources/components/sponsor-roster";
import Sponsors from "~/resources/components/sponsors";
import ChangelogView from "~/resources/views/docs/changelog";
import routes from "~/routes/web";

/** How long a browser may reuse one of these fragments before it asks again. */
const FRAME_CACHE = "public, max-age=3600";

/**
 * Answers with the fragment and an hour of freshness. These responses set no cookie, so a
 * shared cache and the browser may both keep them.
 *
 * @param ctx The request context, used to render the fragment.
 * @param node The region the frame draws.
 */
function frameResponse(ctx: AppContext, node: RemixNode): Response {
	let response = ctx.render(node);
	response.headers.set("Cache-Control", FRAME_CACHE);
	return response;
}

/** The newest release pin, or nothing when the changelog could not be read. */
export const latestReleaseFrame = createAction(routes.frames.latestRelease, async (ctx) => {
	let releases = await readChangelog(siteCache());
	let release = releases[0];
	return frameResponse(ctx, release ? <ReleasePin release={release} /> : null);
});

/** The landing and philosophy sponsor wall. */
export const sponsorsFrame = createAction(routes.frames.sponsors, async (ctx) => {
	let roster = await readStoredSponsors(siteCache());
	return frameResponse(ctx, <Sponsors sponsors={roster.current} />);
});

/** The sponsors page window of who funds the work now. */
export const sponsorRosterFrame = createAction(routes.frames.sponsorRoster, async (ctx) => {
	let roster = await readStoredSponsors(siteCache());
	return frameResponse(ctx, <CurrentSponsors roster={roster} />);
});

/** The sponsors page list of who funded the work before. */
export const pastSponsorsFrame = createAction(routes.frames.pastSponsors, async (ctx) => {
	let roster = await readStoredSponsors(siteCache());
	return frameResponse(ctx, <PastSponsors sponsors={roster.past} />);
});

/** The changelog body, which the stored page leaves for this frame. */
export const changelogFrame = createAction(routes.frames.changelog, async (ctx) => {
	let releases = await readChangelog(siteCache());
	return frameResponse(
		ctx,
		<ChangelogView
			description="Every dated release of the collection, newest first, with its notes."
			releases={releases.map((release) => ({ release, notes: parseNotes(release.notes) }))}
		/>,
	);
});
