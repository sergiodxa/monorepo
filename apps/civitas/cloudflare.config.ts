/**
 * Cloudflare deployment configuration for the civitas worker, read by `cf` and the Vite plugin
 * alike. The Worker only serves the game's page and its assets; the simulation runs in the
 * visitor's browser, so there is no storage, queue or secret to bind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "civitas",
		compatibilityDate: "2026-09-02",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./bootstrap/worker.ts",
		workersDev: true,
		observability: { enabled: true },
		domains: ["civitas.games.sergiodxa.com"],
	},
});
