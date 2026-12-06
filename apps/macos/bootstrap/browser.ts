/**
 * The browser entry. Islands hydrate from the modules below, and the desktop navigation
 * takes over same-app links, forms and Back, reloading the top frame through the desktop
 * resolver so the page updates in place and a redirect the host followed shows its URL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { resolveFrame, startNavigation } from "@sdxc/desktop/client";
import { run } from "remix/component";

/**
 * The island modules a hydration record can name, keyed by the module id the island
 * writes. Listed one by one, so only a component that hydrates becomes a client chunk.
 */
const CLIENT_MODULES: Record<string, () => Promise<unknown>> = {
	"@sdxc/ui/character-count": () => import("@sdxc/ui/character-count"),
	"~/resources/components/echo-console": () => import("~/resources/components/echo-console"),
	"~/resources/components/edited-marker": () => import("~/resources/components/edited-marker"),
	"~/resources/components/note-activity": () => import("~/resources/components/note-activity"),
	"~/resources/components/note-count": () => import("~/resources/components/note-count"),
};

let runtime = run({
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

startNavigation(runtime);
