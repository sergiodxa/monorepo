/**
 * The dependency health check `GET /health` answers. It probes every binding the server
 * reads and every third party a sign-in feature calls, read-only, so a monitor polling it
 * turns red when a dependency breaks rather than when the first visitor hits it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HealthCheck } from "@sdxc/health";
import { isFailure } from "@sdxc/result";
import { env } from "cloudflare:workers";

import type { AppContext } from "~/app/initializers/router";

import { readPolarAccessToken } from "~/app/initializers/billing";
import { openTurnstile } from "~/app/initializers/turnstile";

/** The prefix every signing key file is stored under in the bucket. */
const SIGNING_KEY_PREFIX = "signing:key";

/**
 * GitHub, Polar, Turnstile and the breach lookup each serve one feature with a fallback (the
 * other sign-in methods, the best-effort billing mirror, the rate limits, an advisory check), so
 * their outages warn; the database, KV and the signing keys fail the report, since no token issues without them.
 */
export const health = new HealthCheck<AppContext>({
	serviceId: "auth",
	description: "The OpenID Connect provider behind auth.sergiodxa.com",
	releaseId: env.CF_VERSION_METADATA.id,
});

health
	.probe("database", (ctx) => ctx.db.exec("SELECT 1"), { componentType: "datastore" })
	.probe("kv", () => env.KV.get("healthcheck"), { componentType: "datastore" })
	.probe(
		"signing-keys",
		/** A token can only be signed with a stored key, so an empty bucket fails like an unreachable one. */
		async () => {
			let listed = await env.R2.list({ prefix: SIGNING_KEY_PREFIX, limit: 1 });
			if (listed.objects.length === 0) throw new Error("No signing key is stored");
		},
		{ componentType: "datastore" },
	)
	.probe("polar-secret", () => readPolarAccessToken(), { critical: false })
	.probe("polar", (_, signal) => fetch("https://api.polar.sh/healthz", { signal }), {
		critical: false,
		componentType: "system",
		links: { about: "https://status.polar.sh" },
	})
	.probe(
		"github",
		(_, signal) =>
			fetch("https://api.github.com/rate_limit", {
				headers: { Accept: "application/vnd.github+json", "User-Agent": "auth.sergiodxa.com" },
				signal,
			}),
		{
			critical: false,
			componentType: "system",
			links: { about: "https://www.githubstatus.com" },
			affectedEndpoints: ["/auth/github", "/auth/github/callback"],
		},
	)
	.probe(
		"pwned-passwords",
		(_, signal) => fetch("https://api.pwnedpasswords.com/range/00000", { signal }),
		{ critical: false, componentType: "system" },
	)
	.probe(
		"turnstile",
		/**
		 * Cloudflare refuses a made-up token when it is up and the secret is right. Anything else
		 * means forms go on unchecked, which nobody would notice; with the check off this passes.
		 */
		async () => {
			let checked = await openTurnstile()?.service.verify("health-check");
			if (checked && isFailure(checked) && checked.error.code === "unavailable") {
				throw new Error(`Turnstile cannot check: ${checked.error.providerCodes.join(" ")}`);
			}
		},
		{
			critical: false,
			componentType: "system",
			links: { about: "https://www.cloudflarestatus.com" },
			affectedEndpoints: ["/authorize/email", "/recover", "/password/forgot"],
		},
	);
