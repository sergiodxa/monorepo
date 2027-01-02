/**
 * Cloudflare deployment configuration for the sdxc worker, read by `cf` and the Vite
 * plugin alike. Secrets are declared here so type generation and local dev validation
 * both come from this file, with values supplied by `.dev.vars` and `cf`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "sdxc",
		compatibilityDate: "2026-09-02",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./bootstrap/worker.ts",
		workersDev: true,
		placement: { mode: "smart" },
		/**
		 * Traces are head-sampled at 10%: this is a public documentation site whose pages
		 * take crawler and agent traffic, so full tracing is mostly noise.
		 */
		observability: {
			enabled: true,
			traces: { enabled: true, headSamplingRate: 0.1 },
		},
		/**
		 * The custom domains are declared here so a deploy never drops one; rollback is
		 * redeploying the previous version rather than moving a domain. `sdxc.dev` is the
		 * site's address, and `sdxc.sergiodxa.com` stays attached so its links redirect there.
		 */
		domains: ["sdxc.dev", "sdxc.sergiodxa.com"],
		/**
		 * Bundle pages are files of the deploy. A matching file is served without invoking
		 * the Worker; every live path is named in `runWorkerFirst`, and an unknown path
		 * answers `404.html`.
		 */
		assets: {
			htmlHandling: "drop-trailing-slash",
			notFoundHandling: "404-page",
			runWorkerFirst: [
				"/stats",
				"/stats.json",
				"/stats.md",
				"/search",
				"/docs/contact",
				"/docs/feedback",
				"/mcp",
				"/health",
				"/frames",
				"/frames/*",
				"/examples",
				"/examples/*",
				"/webhooks/*",
				"/reports/*",
				"/showcase",
				"/showcase/*/demo",
				"/showcase/*/demo/*",
				"/showcase/media/*",
				"/demo",
				"/demo/*",
				"/api",
				"/api/*",
				"/docs/packages",
				"/docs/packages/*",
				"/pkg/icons/gallery",
				"/pkg/icons/gallery.md",
				"/*.png",
				"/*/*.png",
				"/*/*/*.png",
				"/*/*/*/*.png",
				"/*/*/*/*/*.png",
			],
		},
		/**
		 * The sponsor list is read into KV on a schedule, so a page never waits on GitHub and
		 * an outage there leaves the previous list standing. GitHub's sponsorship webhook
		 * refreshes it as soon as a sponsor changes, so the weekly run only catches a missed
		 * delivery. npm's download counts are read daily, once yesterday's are published, so
		 * `/stats` renders from storage.
		 */
		triggers: [
			triggers.scheduled({ schedule: "0 5 * * 1" }),
			triggers.scheduled({ schedule: "0 4 * * *" }),
		],
		/**
		 * `CACHE` holds what the site reads back from GitHub — the changelog, and who funds
		 * the work — and every package's npm download history; the rest renders from the
		 * deploy, and each page serves its cached copy when a call fails. A deploy keeps exactly the secrets declared here, so
		 * `GITHUB_TOKEN`, which the sponsor refresh needs, and the secret GitHub signs
		 * sponsorship webhooks with both survive every release.
		 */
		env: {
			CACHE: bindings.kv({ id: "006c6214d1d6469787114fe5b30e6e41" }),
			/**
			 * Every page's rendered social card, keyed by template and content, so a card is
			 * drawn once and served from storage after that. The bucket is shared with the
			 * author's blog; this site's cards live under `sdxc/`.
			 */
			SOCIAL_CARDS: bindings.r2({ name: "social-cards" }),
			/**
			 * The site's own static files, which a showcase item's social card reads its cover
			 * screenshot from while it draws.
			 */
			ASSETS: bindings.assets(),
			/** The deployed version's id, which `/health` reports so a report names its deploy. */
			CF_VERSION_METADATA: bindings.versionMetadata(),
			GITHUB_TOKEN: bindings.secret(),
			GITHUB_SPONSORS_WEBHOOK_SECRET: bindings.secret(),
			/**
			 * Delivers the docs contact form's questions to the author's inbox, from an address
			 * on `sdxc.dev`, which Cloudflare Email must verify as a sending domain. Local dev
			 * sends remotely, so a submission there delivers a real email.
			 */
			EMAIL: bindings.sendEmail({ dev: { remote: true } }),
			/** Signs the docs contact form's honeypot token, so a bot replaying an old form fails. */
			HONEYPOT_SECRET: bindings.secret(),
		},
	},
});
