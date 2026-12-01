/**
 * Refreshes the AniList and Apple Music snapshots the room pages read, daily and whenever the
 * CMS queues it. Each provider syncs on its own, so one failing leaves the other's run intact,
 * and each records how its attempt went for the CMS to show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Cache } from "@sdxc/cache";
import type { Result } from "@sdxc/result";

import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { createJobHandler } from "@sdxc/jobs";
import { failure, isFailure } from "@sdxc/result";
import { env } from "cloudflare:workers";

import type { IntegrationProvider } from "~/app/services/integrations/snapshot";

import jobs from "~/app/jobs";
import { ANILIST_PROVIDER, aniListUser, syncAniList } from "~/app/services/integrations/anilist";
import {
	APPLE_MUSIC_PROVIDER,
	appleMusicCredentials,
	syncAppleMusic,
} from "~/app/services/integrations/apple-music";
import { recordSyncStatus } from "~/app/services/integrations/snapshot";

/** How one provider's turn ended, as the job's log line records it. */
export type ProviderOutcome = "skipped" | "synced" | "failed";

/** One provider's turn as the job logs it; `error` is set only for a failed one. */
export interface ProviderReport {
	outcome: ProviderOutcome;
	error: string | null;
}

/** The report of a provider the run did not try. */
const SKIPPED: ProviderReport = { outcome: "skipped", error: null };

/**
 * Runs one provider's sync and records its status. A sync that answers `null` had nothing to
 * read with (no user token yet) and records nothing, like an unconfigured provider.
 *
 * @param cache The `CACHE` namespace the status is kept in.
 * @param provider Whose sync it is.
 * @param sync The provider's sync, already bound to its configuration.
 * @returns How the turn ended.
 */
export async function runProvider(
	cache: Cache,
	provider: IntegrationProvider,
	sync: () => Promise<Result<unknown, Error>>,
): Promise<ProviderReport> {
	let result = await sync().catch((error: unknown) =>
		failure(error instanceof Error ? error : new Error(String(error))),
	);

	if (isFailure(result)) {
		await recordSyncStatus(cache, provider, result.error);
		return { outcome: "failed", error: result.error.message };
	}
	if (result.data === null) return SKIPPED;

	await recordSyncStatus(cache, provider, null);
	return { outcome: "synced", error: null };
}

/**
 * Syncs AniList, then Apple Music, logging each provider's outcome; an unconfigured provider is
 * skipped without a status write, and a failed one never stops the next.
 */
export default createJobHandler(jobs.integrations.sync, async (ctx) => {
	let cache = new WorkerKVCache(env.CACHE);
	let auth = new WorkerKVCache(env.AUTH);

	let user = aniListUser();
	let anilist = user
		? await runProvider(cache, ANILIST_PROVIDER, () => syncAniList(cache, user))
		: SKIPPED;

	let credentials = appleMusicCredentials();
	let appleMusic = credentials
		? await runProvider(cache, APPLE_MUSIC_PROVIDER, () => syncAppleMusic(cache, auth, credentials))
		: SKIPPED;

	ctx.log.set({
		integrations: {
			anilist: anilist.outcome,
			anilistError: anilist.error,
			appleMusic: appleMusic.outcome,
			appleMusicError: appleMusic.error,
		},
	});
});
