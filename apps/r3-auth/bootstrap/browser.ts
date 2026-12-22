/**
 * Browser entry point. Pages are server-rendered HTML; the runtime hydrates their islands,
 * each loaded from the chunk the renderer named for its `clientEntry(import.meta.url)`
 * identity, or from the map below when a package names its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { run } from "remix/component";

import { needsDocumentLoad } from "~/app/services/document-load";

/**
 * Islands that ship inside a package, keyed by the specifier the server writes for them,
 * which a browser can only resolve through the bundler.
 */
const PACKAGE_MODULES: Record<string, () => Promise<unknown>> = {
	"@sdxc/lazy-frame/ui": () => import("@sdxc/lazy-frame/ui"),
	"@sdxc/ui/app/app-shell-toggle": () => import("@sdxc/ui/app/app-shell-toggle"),
	"@sdxc/ui/app/filter-bar": () => import("@sdxc/ui/app/filter-bar"),
	"@sdxc/ui/app/save-bar": () => import("@sdxc/ui/app/save-bar"),
};

run({
	async loadModule(moduleUrl, exportName) {
		let load = PACKAGE_MODULES[moduleUrl];
		let mod: unknown = load ? await load() : await import(moduleUrl);

		if (!mod || typeof mod !== "object") {
			throw new Error(`Invalid client entry module: ${moduleUrl}`);
		}

		let entry = Reflect.get(mod, exportName);

		if (typeof entry !== "function") {
			throw new Error(`Missing client entry export ${exportName} in ${moduleUrl}`);
		}

		return entry;
	},
	/**
	 * Sends a urlencoded submission as `URLSearchParams`, with file values given
	 * as their name — the one thing this encoding carries for a file — and
	 * returns the raw response so the frame can read a redirect's URL from it. A page that has to
	 * be loaded whole is loaded again as one, and the frame waits while the browser leaves.
	 */
	async resolveFrame(src, options) {
		let { target, signal, method, formData, encType } = options ?? {};

		let headers = new Headers({ accept: "text/html" });
		if (target) headers.set("x-remix-target", target);

		let body =
			formData && encType === "application/x-www-form-urlencoded"
				? new URLSearchParams(
						Array.from(formData, ([key, value]): [string, string] => [
							key,
							value instanceof File ? value.name : value,
						]),
					)
				: formData;

		let response = await fetch(src, { credentials: "same-origin", headers, signal, method, body });
		if (target || !needsDocumentLoad(response)) return response;

		location.replace(response.url);
		return await new Promise<never>(() => {});
	},
});
