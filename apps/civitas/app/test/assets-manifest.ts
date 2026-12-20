/**
 * The asset manifest tests read in place of the one the Vite plugin writes, which only a dev
 * server or a build produces. Shaped as a build's, so a rendered document links the same
 * kinds of tags production serves and a test can name the files it expects.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildAssetsManifest } from "@pitlane/assets";

/** Where the client entry is served from, which a test finds in a hydrating page's script tag. */
export const CLIENT_ENTRY_HREF = "/assets/browser.js";

/** Where the game island is served from, as a build names its chunk. */
export const GAME_ISLAND_HREF = "/assets/game.js";

/** The one stylesheet the document links, as a build combines the seven it imports. */
export const STYLESHEET_HREF = "/assets/index.css";

const MANIFEST: BuildAssetsManifest = {
	mode: "build",
	entries: {
		"bootstrap/browser.ts": CLIENT_ENTRY_HREF,
		"resources/components/game/game.tsx": GAME_ISLAND_HREF,
	},
	assets: {},
	importMap: { imports: {} },
	serverEnvironment: "ssr",
	environments: {
		client: {
			role: "client",
			modules: { "bootstrap/browser.ts": { preloads: [CLIENT_ENTRY_HREF], stylesheets: [] } },
		},
		ssr: {
			role: "server",
			modules: {
				"resources/layouts/document.tsx": { preloads: [], stylesheets: [STYLESHEET_HREF] },
			},
		},
	},
};

export default MANIFEST;
