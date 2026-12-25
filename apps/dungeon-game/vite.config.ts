/**
 * Vite build configuration for the dungeon-game app. The Cloudflare plugin runs the worker in the
 * SSR environment, while the Remix plugin builds the client entry and the game island, and writes
 * the asset manifest the document resolves them through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Plugin } from "vite-plus";

import { cloudflare } from "@cloudflare/vite-plugin";
import { remix } from "@pitlane/vite-plugin-remix";
import { defineConfig } from "vite-plus";

/**
 * Names each build, which is how a cached page of the wiki is known to be current: every text and number
 * ships inside the bundle, so one build is one version of every page.
 */
const BUILD_ID = Date.now().toString(36);

/**
 * Writes `offline.json`: every script the browser may ask for, the threads' included. The page keeps them
 * all on the device, so the game opens without a connection.
 */
function listFiles(): Plugin {
	return {
		name: "dungeon-game:list-files",
		apply: "build",
		applyToEnvironment: (environment) => environment.name === "client",
		generateBundle: {
			order: "post",
			handler(_, bundle) {
				let files = Object.keys(bundle).filter((name) => name.startsWith("assets/"));
				let source = JSON.stringify({ files: files.map((name) => `/${name}`) });
				this.emitFile({ type: "asset", fileName: "offline.json", source });
			},
		},
	};
}

export default defineConfig(({ command }) => ({
	server: { port: 3014 },

	/** The dev server reloads code under one process, so it names no build and nothing is reused. */
	define: { __BUILD_ID__: command === "build" ? JSON.stringify(BUILD_ID) : "undefined" },

	resolve: { tsconfigPaths: true },

	plugins: [
		remix({
			clientEntry: "bootstrap/browser.ts",
			serverEntry: "bootstrap/worker.ts",
			serverHandler: false,
		}),
		listFiles(),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
	],
}));
