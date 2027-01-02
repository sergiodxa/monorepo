/**
 * Cloudflare Worker entry point for the demo host. Every request reads the KV block flag
 * first and answers `503` while it is set; the fifteen-minute cron reads invocation counts
 * and writes that flag when a burst is underway.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import { logger } from "~/app/initializers/logger";
import { createWebRouter } from "~/app/initializers/router";
import { BLOCK_KEY, blockedResponse, nextBlock, readRecentRequests } from "~/app/services/burst";

/** The account that owns the demo Worker, which GraphQL analytics are filtered to. */
const ACCOUNT_ID = "82ca3cc24dbc7bcd5c0c2cde9c0b492b";

/** The deployed script name analytics reports invocations for. */
const SCRIPT_NAME = "sdxc-demos";

export default {
	/**
	 * Answers `503` while the block flag is set, so a burst stops before a demo renders.
	 * The KV read is cached for thirty seconds inside the colo. A miss that names a stored
	 * file, such as a hashed script, is answered from the asset directory.
	 */
	async fetch(request: Request, env: Cloudflare.Env) {
		let blocked = blockedResponse(await env.CACHE.get(BLOCK_KEY, { cacheTtl: 30 }));
		if (blocked !== null) return blocked;
		let router = createWebRouter();
		let response = await router.fetch(request);
		if (response.status !== 404) return response;
		let asset = await env.ASSETS.fetch(request);
		return asset.status === 404 ? response : asset;
	},

	/**
	 * Reads the last fifteen minutes of invocations and writes or extends the block flag
	 * when they cross the burst line. A missing analytics token skips the run.
	 */
	async scheduled(_event: ScheduledController, env: Cloudflare.Env) {
		let log = logger.open("cron", { trigger: "demos.burst" });
		await log
			.run(async () => {
				let token = env.CLOUDFLARE_ANALYTICS_TOKEN;
				if (!token) return void log.set({ skipped: "missing_token" });
				let read = await readRecentRequests(token, ACCOUNT_ID, SCRIPT_NAME);
				if (isFailure(read)) {
					log.fail(read.error, {});
					return;
				}
				let stored = await env.CACHE.get(BLOCK_KEY);
				let current = readBlock(stored);
				let next = nextBlock(read.data, current);
				if (next === null) return void log.set({ requests: read.data, blocked: false });
				await env.CACHE.put(BLOCK_KEY, JSON.stringify(next.state), {
					expirationTtl: next.ttl,
				});
				log.set({ requests: read.data, blocked: true, level: next.state.level, ttl: next.ttl });
			})
			.catch(() => undefined);
	},
} satisfies ExportedHandler<Cloudflare.Env>;

/**
 * The stored block level, or `null` when the value is missing or unreadable.
 *
 * @param stored The KV value, if any.
 */
function readBlock(stored: string | null): { level: 1 | 2 | 3 } | null {
	if (stored === null) return null;
	try {
		let parsed = JSON.parse(stored) as { level?: number };
		if (parsed.level === 1 || parsed.level === 2 || parsed.level === 3) {
			return { level: parsed.level };
		}
	} catch {
		return null;
	}
	return null;
}
