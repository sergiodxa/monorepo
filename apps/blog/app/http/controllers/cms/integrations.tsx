/**
 * CMS controller for the integrations screen: what each provider is configured with, how its
 * last sync went and how old each snapshot is, a manual sync, Apple Music's authorization, and
 * the choice of which library playlists are public.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cache } from "@sdxc/cache";

import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { redirect } from "@sdxc/http/response";
import { isFailure, isSuccess } from "@sdxc/result";
import { securityHeadersOverride } from "@sdxc/security-headers/middleware";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { IntegrationProvider } from "~/app/services/integrations/snapshot";

import { getEnv } from "~/app/http/middleware/env";
import { flashToast } from "~/app/http/toast";
import {
	AppleMusicPlaylistsSchema,
	AppleMusicTokenSchema,
} from "~/app/http/validators/cms/integrations";
import jobs from "~/app/jobs";
import {
	ANILIST_PROVIDER,
	ANILIST_SNAPSHOTS,
	aniListUser,
} from "~/app/services/integrations/anilist";
import {
	APPLE_MUSIC_PROVIDER,
	APPLE_MUSIC_SNAPSHOTS,
	appleMusicCredentials,
	createDeveloperToken,
	fetchLibraryPlaylists,
	readSettings,
	readUserToken,
	storeUserToken,
	updateSettings,
} from "~/app/services/integrations/apple-music";
import { describeSnapshot, readSyncStatus } from "~/app/services/integrations/snapshot";
import { CMSIntegrationsView } from "~/resources/views/cms/integrations";
import routes from "~/routes/web";

/** How long the developer token handed to the admin's browser lives. */
const BROWSER_TOKEN_SECONDS = 60 * 60;

/**
 * Every snapshot of one provider, with its age and size.
 *
 * @param cache The `CACHE` namespace.
 * @param provider Whose snapshots they are.
 * @param names The snapshot names, keyed by what the page labels them.
 */
function describeAll(
	cache: Cache,
	provider: IntegrationProvider,
	names: Record<string, string>,
): Promise<CMSIntegrationsView.SnapshotRow[]> {
	return Promise.all(Object.values(names).map((name) => describeSnapshot(cache, provider, name)));
}

/**
 * Apple Music's part of the page: whether it is configured and authorized, a developer token
 * for MusicKit JS limited to this origin, and the library playlists read live from Apple.
 *
 * @param auth The `AUTH` namespace.
 * @param origin The page's origin, which the browser token is limited to.
 */
async function appleMusicPanel(
	auth: Cache,
	origin: string,
): Promise<CMSIntegrationsView.AppleMusicState> {
	let credentials = appleMusicCredentials();
	let settings = await readSettings(auth);
	let panel: CMSIntegrationsView.AppleMusicState = {
		configured: credentials !== null,
		authorized: false,
		needsReauthorization: settings.needsReauthorization,
		authorizedAt: settings.authorizedAt,
		developerToken: null,
		publicPlaylists: settings.publicPlaylists,
		library: null,
		libraryError: null,
	};
	if (credentials === null) return panel;

	let browserToken = await createDeveloperToken(credentials, {
		seconds: BROWSER_TOKEN_SECONDS,
		origin: [origin],
	});
	if (isFailure(browserToken)) return { ...panel, libraryError: browserToken.error.message };
	panel.developerToken = browserToken.data;

	let userToken = await readUserToken(auth);
	if (userToken === null) return panel;
	panel.authorized = true;

	let library = await fetchLibraryPlaylists({ developerToken: browserToken.data, userToken });
	if (isSuccess(library)) return { ...panel, library: library.data };

	if (library.error.reason === "unauthorized") {
		await updateSettings(auth, { needsReauthorization: true });
		panel.needsReauthorization = true;
	}
	return { ...panel, libraryError: library.error.message };
}

/** The page's list address, which every write redirects back to. */
function back(): Response {
	return redirect(routes.cms.integrations.index.href(), { status: redirect.Status.SeeOther });
}

/**
 * The integrations screen and its writes. Reads answer with HTML; each form write answers See
 * Other back to the screen with a toast, and the token post answers 204 for the island.
 */
export default createController(routes.cms.integrations, {
	/**
	 * MusicKit JS authorizes in a popup on Apple's origin that reports back to this page, which
	 * needs the opener kept; every other CMS page isolates its window.
	 */
	middleware: [securityHeadersOverride({ crossOriginOpenerPolicy: "same-origin-allow-popups" })],

	actions: {
		/**
		 * Shows each provider's configuration, sync status and snapshot ages, and for Apple Music
		 * the grant and the playlist choice.
		 *
		 * @param ctx Request context carrying the URL the browser token is limited to.
		 * @returns The integrations page.
		 */
		index: async (ctx) => {
			let cache = new WorkerKVCache(getEnv("CACHE"));
			let auth = new WorkerKVCache(getEnv("AUTH"));

			let [aniListStatus, aniListSnapshots, appleStatus, appleSnapshots, appleMusic] =
				await Promise.all([
					readSyncStatus(cache, ANILIST_PROVIDER),
					describeAll(cache, ANILIST_PROVIDER, ANILIST_SNAPSHOTS),
					readSyncStatus(cache, APPLE_MUSIC_PROVIDER),
					describeAll(cache, APPLE_MUSIC_PROVIDER, APPLE_MUSIC_SNAPSHOTS),
					appleMusicPanel(auth, ctx.url.origin),
				]);

			return ctx.render(CMSIntegrationsView, {
				now: new Date().toISOString(),
				syncAction: routes.cms.integrations.sync.href(),
				aniList: {
					user: aniListUser(),
					status: aniListStatus,
					snapshots: aniListSnapshots,
				},
				appleMusic: {
					...appleMusic,
					status: appleStatus,
					snapshots: appleSnapshots,
					tokenAction: routes.cms.integrations.appleMusicToken.href(),
					playlistsAction: routes.cms.integrations.appleMusicPlaylists.href(),
				},
			});
		},

		/**
		 * Queues `integrations.sync`, which runs on the queue within moments.
		 *
		 * @param ctx Request context carrying the job enqueuer.
		 * @returns See Other back to the screen.
		 */
		sync: async (ctx) => {
			await ctx.jobs.enqueue(jobs.integrations.sync);
			flashToast("Sync queued. Reload in a moment to see it.");
			return back();
		},

		/**
		 * Stores the Music User Token MusicKit JS granted, in `AUTH` and never in a snapshot.
		 *
		 * @param ctx Request context carrying the posted form.
		 * @returns 204 once stored, 422 for a missing token, 500 when `AUTH` refused the write.
		 */
		appleMusicToken: async (ctx) => {
			let form = await validate(ctx.get(FormData), AppleMusicTokenSchema);
			if (isFailure(form)) return new Response(null, { status: 422 });

			let stored = await storeUserToken(new WorkerKVCache(getEnv("AUTH")), form.data.token);
			if (isFailure(stored)) return new Response(null, { status: 500 });

			flashToast("Apple Music authorized");
			return new Response(null, { status: 204 });
		},

		/**
		 * Saves which library playlists are public; the next sync snapshots exactly those.
		 *
		 * @param ctx Request context carrying the checked playlists.
		 * @returns See Other back to the screen.
		 */
		appleMusicPlaylists: async (ctx) => {
			let form = await validate(ctx.get(FormData), AppleMusicPlaylistsSchema);
			if (isFailure(form)) {
				flashToast("The playlist choice could not be read", "danger");
				return back();
			}

			let checked = form.data.playlist ?? [];
			let publicPlaylists = [...new Set(typeof checked === "string" ? [checked] : checked)];
			let saved = await updateSettings(new WorkerKVCache(getEnv("AUTH")), { publicPlaylists });

			if (isFailure(saved)) flashToast("The playlist choice was not saved", "danger");
			else flashToast("Public playlists saved. They appear after the next sync.");
			return back();
		},
	},
});
