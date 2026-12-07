/**
 * The browser entry. Islands hydrate from the modules below, and Remix's runtime takes
 * same-app links, forms and Back through the Navigation API, which WebKit fires for the
 * app's loopback origin, so each page updates in place instead of loading a new document.
 * Islands translate in the language the server wrote into `<html lang>`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { setIntl } from "@sdxc/i18n/ui";
import { run } from "remix/component";

import { translate } from "~/app/initializers/i18n";

/**
 * The island modules a hydration record can name, keyed by the module id the island
 * writes. Listed one by one, so only a component that hydrates becomes a client chunk.
 */
const CLIENT_MODULES: Record<string, () => Promise<unknown>> = {
	"@sdxc/ui/character-count": () => import("@sdxc/ui/character-count"),
	"~/resources/components/echo-console": () => import("~/resources/components/echo-console"),
	"~/resources/components/edited-marker": () => import("~/resources/components/edited-marker"),
	"~/resources/components/live-location": () => import("~/resources/components/live-location"),
	"~/resources/components/note-activity": () => import("~/resources/components/note-activity"),
	"~/resources/components/note-count": () => import("~/resources/components/note-count"),
	"~/resources/components/note-map": () => import("~/resources/components/note-map"),
};

setIntl(translate(document.documentElement.lang).intl);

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
