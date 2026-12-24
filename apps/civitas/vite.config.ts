/**
 * Vite build configuration for the civitas app. The Cloudflare plugin runs the worker in the
 * SSR environment, while the Remix plugin builds the client entry, the game island and the
 * simulation's Web Worker, and writes the asset manifest the document resolves them through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { cloudflare } from "@cloudflare/vite-plugin";
import { remix } from "@pitlane/vite-plugin-remix";
import { defineConfig } from "vite-plus";

/**
 * Names each build, which is how a cached page of the wiki is known to be current: every text and number
 * ships inside the bundle, so one build is one version of every page.
 */
const BUILD_ID = Date.now().toString(36);

export default defineConfig(({ command }) => ({
	server: { port: 3013 },

	/** The dev server reloads code under one process, so it names no build and nothing is reused. */
	define: { __BUILD_ID__: command === "build" ? JSON.stringify(BUILD_ID) : "undefined" },

	resolve: { tsconfigPaths: true },

	worker: { format: "es" },

	plugins: [
		remix({
			clientEntry: "bootstrap/browser.ts",
			serverEntry: "bootstrap/worker.ts",
			serverHandler: false,
		}),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
	],
}));
