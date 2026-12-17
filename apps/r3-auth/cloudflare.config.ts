/**
 * Cloudflare deployment configuration for the `auth` worker, read by `cf` and the Vite
 * plugin alike. Every binding, trigger and secret the authorization server reads is
 * declared here, so `env` types and local dev validation both come from this file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bindings, defineConfig, triggers } from "cf/config";

/**
 * The production site key of the Turnstile widget on the forms that mail a typed address. It is
 * public, and the widget serves several sites. While it is filled in, a deploy requires
 * `TURNSTILE_SECRET_KEY`; blank turns the check off and drops the secret.
 */
const TURNSTILE_SITE_KEY: string = "0x4AAAAAAEEjr9wWsaEftPqu";

export default defineConfig(({ mode }) => ({
	worker: {
		/**
		 * This app deploys *as* the `auth` worker, so one worker keeps the hostname, the queue
		 * role and the secrets already set on it, and a bad release is undone by rolling the
		 * worker back to its previous version.
		 */
		name: "auth",
		compatibilityDate: "2026-09-02",
		/**
		 * Node built-ins must resolve: the billing and JWT dependencies reach for them, so
		 * dropping the flag is a change to verify on its own.
		 */
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./bootstrap/worker.ts",
		workersDev: true,
		placement: { mode: "off" },
		observability: { enabled: true },
		/**
		 * Answers for the pictures and logos near their visitors, without running this worker. The
		 * router marks everything else as never kept. A deploy starts on an empty cache.
		 */
		cache: { enabled: true, crossVersionCache: false },
		/**
		 * The hostname every relying party has hardcoded, and the one the issuer claims. It
		 * lives with the worker that answers it, and a deploy claiming a hostname another
		 * worker still holds is refused, so this line and that release are the same step.
		 */
		domains: ["auth.sergiodxa.com"],
		triggers: [
			/**
			 * Enqueues the expired-session sweep and the two-step reset reminders at midnight UTC. Paired with the `auth` consumer
			 * below, which is what reads the message this publishes.
			 */
			triggers.scheduled({ schedule: "0 0 * * *" }),
			/**
			 * A Cloudflare queue has exactly one consumer, so this worker owns the role. Three
			 * deliveries are each job's whole budget, the sweep's and every email's; a message
			 * that spends them lands in `auth-dlq`, so a failure leaves a record.
			 */
			triggers.queue({ name: "auth", deadLetterQueue: "auth-dlq", maxRetries: 3 }),
			/** Consumes the dead-letter queue so what `auth` gave up on is recorded and acked. */
			triggers.queue({ name: "auth-dlq" }),
		],
		env: {
			DB: bindings.d1({ name: "auth", id: "1549b30f-b4ba-48b0-b08a-76b8003a37db" }),
			KV: bindings.kv({ id: "848d0b8592b64956999bc9769bee6c8e" }),
			/**
			 * Holds the ES256 signing key pair. Every worker issuing tokens for this issuer must
			 * read the same file, or tokens stop verifying against the published JWKS.
			 */
			R2: bindings.r2({ name: "auth" }),
			/**
			 * The profile pictures and app logos this server hosts, apart from the signing keys so
			 * code that stores an upload can never reach them.
			 */
			AVATARS: bindings.r2({ name: "auth-avatars" }),
			/** Publishes the daily sweep and every queued email onto the queue this worker consumes. */
			QUEUE: bindings.queue({ name: "auth" }),
			/**
			 * Writes a body the dispatcher can never read straight to the dead-letter queue, so
			 * the three deliveries stay available for the failures a retry does fix.
			 */
			DLQ: bindings.queue({ name: "auth-dlq" }),
			/**
			 * Every message goes to a subject's own address, so it accepts any verified sender
			 * and destination. `bun dev` prints its mail and leaves this unused, so nothing sent
			 * locally reaches an inbox; sender verification and limits are exercised once deployed.
			 */
			EMAIL: bindings.sendEmail(),
			/**
			 * Read only while provisioning a brand-new subject, from the account's store. A first
			 * sign-in completes when the read fails, since the billing mirror is best effort.
			 */
			POLAR_ACCESS_TOKEN: bindings.secretsStoreSecret({
				storeId: "e8d9e39c4db6485bbd65a9658e8f9a71",
				secretName: "POLAR_ACCESS_TOKEN",
			}),
			/**
			 * Token endpoint: 20 requests per minute per client. Every limit below is also
			 * declared to the adapters in `app/services/rate-limiters.ts`, which is what makes
			 * the `RateLimit` response headers truthful, so keep the two in step.
			 */
			TOKEN_RATE_LIMITER: bindings.rateLimit({
				namespace: "1001",
				simple: { limit: 20, period: 60 },
			}),
			/** Introspection endpoint: 100 requests per minute per client. */
			INTROSPECT_RATE_LIMITER: bindings.rateLimit({
				namespace: "1002",
				simple: { limit: 100, period: 60 },
			}),
			/** Revocation endpoint: 50 requests per minute per client. */
			REVOKE_RATE_LIMITER: bindings.rateLimit({
				namespace: "1003",
				simple: { limit: 50, period: 60 },
			}),
			/**
			 * Authorization endpoint: 30 requests per minute per IP. A development server allows
			 * ten times that, since the executable spec suite drives every sign-in from one address.
			 */
			AUTHORIZE_RATE_LIMITER: bindings.rateLimit({
				namespace: "1004",
				simple: { limit: mode === "production" ? 30 : 300, period: 60 },
			}),
			/** Login routes: 10 requests per minute per IP, the strictest budget; 100 in development. */
			LOGIN_RATE_LIMITER: bindings.rateLimit({
				namespace: "1005",
				simple: { limit: mode === "production" ? 10 : 100, period: 60 },
			}),
			/** Username checks while typing: 60 requests per minute per person. */
			USERNAME_RATE_LIMITER: bindings.rateLimit({
				namespace: "1006",
				simple: { limit: 60, period: 60 },
			}),
			/** The deployed version's id, sent as the health report's `releaseId`. */
			CF_VERSION_METADATA: bindings.versionMetadata(),
			/**
			 * Plain secrets, read on ordinary requests, so each one needs a local value too:
			 * `.dev.vars` in development, `cf workers secrets` in production.
			 */
			COOKIE_SESSION_SECRET: bindings.secret(),
			GITHUB_CLIENT_ID: bindings.secret(),
			GITHUB_CLIENT_SECRET: bindings.secret(),
			UPTIME_CRON_API_KEY: bindings.secret(),
			/**
			 * Encrypts authenticator secrets and keys recovery codes. Changing it makes every
			 * stored one unreadable, so it is set once and kept.
			 */
			TWO_STEP_SECRET: bindings.secret(),
			/**
			 * Declared outside production builds only, since a deploy requires every secret it
			 * declares. The Polar token stands in for the Secrets Store binding, which has no local
			 * value. The Arachnid Shield pair turns the picture check on, which production has off:
			 * moving the pair above, next to the others, and setting both turns it on there. The
			 * Turnstile pair comes from `.dev.vars` here, so a local build takes Cloudflare's test keys.
			 */
			...(mode === "production"
				? {}
				: {
						TURNSTILE_SITE_KEY: bindings.secret(),
						TURNSTILE_SECRET_KEY: bindings.secret(),
						POLAR_ACCESS_TOKEN_LOCAL: bindings.secret(),
						ARACHNID_SHIELD_USERNAME: bindings.secret(),
						ARACHNID_SHIELD_PASSWORD: bindings.secret(),
					}),
			...(mode === "production" && TURNSTILE_SITE_KEY !== ""
				? {
						TURNSTILE_SITE_KEY: bindings.text(TURNSTILE_SITE_KEY),
						TURNSTILE_SECRET_KEY: bindings.secret(),
					}
				: {}),
		},
	},
}));
