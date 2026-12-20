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

export default defineConfig({
	server: { port: 3013 },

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
});
