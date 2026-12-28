/**
 * The browser's entry point: boots the Remix component runtime and resolves the island
 * modules a server-rendered page hydrates. A page with no island links no script, so this
 * file only runs where an island asks for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { run } from "remix/component";

/**
 * The island modules a hydration record can name while `vp dev` serves sources, keyed by the
 * source path the island writes. A build writes each island's hashed chunk URL instead, which
 * the page's import map resolves, so any other URL is imported as it is.
 */
const CLIENT_MODULES: Record<string, () => Promise<Record<string, unknown>>> = {
	"/resources/components/game/game.tsx": () => import("~/resources/components/game/game"),
};

run({
	/** Resolves a hydrated island's export from the module URL the server wrote. */
	async loadModule(moduleUrl, exportName) {
		let load = CLIENT_MODULES[moduleUrl];
		let mod =
			load === undefined ? ((await import(moduleUrl)) as Record<string, unknown>) : await load();
		let entry = mod[exportName];
		if (typeof entry !== "function") {
			throw new Error(`Missing client entry export ${exportName} in ${moduleUrl}`);
		}
		return entry;
	},
});
