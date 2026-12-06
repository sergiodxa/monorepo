/**
 * The browser entry. Links and forms load whole documents, because WebKit lets a page on a
 * custom scheme intercept only fragment changes; frame reloads go through the desktop
 * resolver, which carries a redirect the host followed, and islands hydrate from below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { resolveFrame } from "@sdxc/desktop/client";
import { run } from "remix/component";

/**
 * The island modules a hydration record can name, keyed by the module id the island
 * writes. Listed one by one, so only a component that hydrates becomes a client chunk.
 */
const CLIENT_MODULES: Record<string, () => Promise<unknown>> = {
	"@sdxc/ui/character-count": () => import("@sdxc/ui/character-count"),
};

run({
	resolveFrame,
	/** Resolves a hydrated island's module and named export from the id the server wrote. */
	async loadModule(moduleId, exportName) {
		let load = CLIENT_MODULES[moduleId];
		if (!load) throw new Error(`Unknown client entry module: ${moduleId}`);

		let mod = await load();
		if (!mod || typeof mod !== "object") {
			throw new Error(`Invalid client entry module: ${moduleId}`);
		}

		let entry = Reflect.get(mod, exportName);
		if (typeof entry !== "function") {
			throw new Error(`Missing client entry export ${exportName} in ${moduleId}`);
		}

		return entry;
	},
});
