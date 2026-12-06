/**
 * The browser entry. It keeps every link and form a full document load, because the host
 * answers a redirect with a page that runs `location.replace`, which only takes effect on a
 * document load, and then hydrates the page's islands from the modules listed here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { run } from "remix/component";

/**
 * The island modules a hydration record can name, keyed by the module id the island
 * writes. Listed one by one, so only a component that hydrates becomes a client chunk.
 */
const CLIENT_MODULES: Record<string, () => Promise<unknown>> = {
	"@sdxc/ui/character-count": () => import("@sdxc/ui/character-count"),
};

/**
 * Stops the client runtime from intercepting navigations, so the browser performs each
 * one as a document load and a redirect page's `location.replace` runs.
 */
function keepDocumentNavigations() {
	let navigation = Reflect.get(window, "navigation");
	if (!(navigation instanceof EventTarget)) return;
	navigation.addEventListener("navigate", (event) => event.stopImmediatePropagation());
}

keepDocumentNavigations();

run({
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
