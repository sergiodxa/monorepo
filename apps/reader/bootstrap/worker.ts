/**
 * Cloudflare Worker entry point. `fetch` builds the web router and forwards the request to
 * it, `scheduled` runs the daily erasures and billing reconciliation, and `queue` runs background jobs
 * through the dispatcher. It also re-exports both Durable Object classes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as cloudflare from "@sdxc/jobs/cloudflare";
import { isFailure, wrap } from "@sdxc/result";
import { env } from "cloudflare:workers";

import { dispatcher } from "~/app/initializers/dispatcher";
import { logger } from "~/app/initializers/logger";
import { createWebRouter } from "~/app/initializers/router";
import { eraseDeletedAccounts } from "~/app/services/account-erasure";
import { reconcileBilling } from "~/app/services/billing-sync";

export { FeedDO } from "~/app/models/feed-store";
export { UserDO } from "~/app/models/user-store";

/** The queue entrypoint, bound to the dispatcher every job runs through. */
const handlers = cloudflare.worker(dispatcher);

/**
 * Whether the request arrived on a host that serves HTTPS, which decides the session
 * cookie's `Secure` flag. A local run and a `workers.dev` preview both answer over plain
 * HTTP, where a `Secure` cookie is dropped and every sign-in silently fails.
 */
function isSecureHost(request: Request): boolean {
	let hostname = new URL(request.url).hostname;
	if (hostname === "localhost") return false;
	if (hostname === "127.0.0.1") return false;
	if (hostname.endsWith(".workers.dev")) return false;
	return true;
}

export default {
	/** Handles an incoming request by building the app router and forwarding to it. */
	async fetch(request: Request) {
		let router = createWebRouter({
			kv: env.KV,
			cookieSecret: env.COOKIE_SESSION_SECRET,
			secure: isSecureHost(request),
		});

		return await router.fetch(request);
	},

	/**
	 * Finishes every account erasure still owed, then re-reads what the platform says about
	 * every reader who has ever reached a checkout, which recovers a delivery nobody received.
	 * Erasures go first, so nobody just deleted is asked about.
	 */
	async scheduled(event, _environment, context) {
		context.waitUntil(
			logger.open("cron", { cron: { expression: event.cron } }).run(async (log) => {
				let erased = await wrap(() => eraseDeletedAccounts());
				if (isFailure(erased)) log.fail(erased.error);
				else log.set({ erasures: erased.data });

				await reconcileBilling();
			}),
		);
	},

	/** Runs each delivered message as the job it names, such as a feed's history walk. */
	async queue(batch: MessageBatch) {
		await handlers.queue(batch);
	},
} satisfies ExportedHandler<Cloudflare.Env>;
