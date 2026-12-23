/**
 * Cloudflare deployment configuration for the dungeon-game worker, read by `cf` and the Vite plugin
 * alike. The Worker only serves the game's page and its assets; the game runs in the
 * player's browser, so there is no storage, queue or secret to bind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "dungeon-game",
		compatibilityDate: "2026-09-02",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./bootstrap/worker.ts",
		/** A playthrough is kept by its address, so the game answers at this one only. */
		workersDev: false,
		domains: ["rpg.games.sergiodxa.com"],
		observability: { enabled: true },
	},
});
