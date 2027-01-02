/**
 * Cloudflare deployment configuration for the demo host, read by `cf` and the Vite
 * plugin alike. The KV namespace holds the burst block flag; the analytics token lets
 * the fifteen-minute cron decide when to write it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "sdxc-demos",
		compatibilityDate: "2026-09-02",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./bootstrap/worker.ts",
		workersDev: true,
		placement: { mode: "smart" },
		observability: {
			enabled: true,
			traces: { enabled: true, headSamplingRate: 0.1 },
		},
		domains: ["demo.sdxc.dev"],
		triggers: [triggers.scheduled({ schedule: "*/15 * * * *" })],
		/**
		 * Every request reaches the Worker, including a static file, so the burst flag can
		 * answer `503` before a demo or one of its pictures is served.
		 */
		assets: { runWorkerFirst: true },
		env: {
			/** Holds the burst block flag. A missing key means demos answer as usual. */
			CACHE: bindings.kv({ id: "0c16721b7b5b4d24b9aec63e6f59e669" }),
			/** The demo host's own static files, such as generated art under `/demos/`. */
			ASSETS: bindings.assets(),
			CF_VERSION_METADATA: bindings.versionMetadata(),
			/** Reads `workersInvocationsAdaptive` for this script. */
			CLOUDFLARE_ANALYTICS_TOKEN: bindings.secret(),
		},
	},
});
