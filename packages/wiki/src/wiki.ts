/**
 * The wiki an app installs: one configured instance that puts its pages on the app's router. The app keeps
 * its router, document and headers, and the wiki answers the addresses below its base.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { failure } from "@sdxc/result";

import type { WikiRouter } from "./routes/map.js";
import type { RoutesOptions } from "./routes/options.js";
import type { Renderers } from "./routes/respond.js";

import { WikiContentError, WikiThemeError } from "./errors.js";
import { mapRoutes } from "./routes/map.js";
import { checkOptions } from "./routes/options.js";

/** What every wiki renders with: the article renderer and the theme, chosen here alone. */
const RENDERERS: Renderers = {
	renderArticle: async () => failure(new WikiContentError("The article renderer is not connected")),
	renderScreen: () => failure(new WikiThemeError("The theme is not connected")),
};

/**
 * A wiki, configured once when the app starts.
 *
 * @example let wiki = new Wiki({ name: "Caves", base: "/wiki", language: en, source, render });
 */
export class Wiki {
	readonly #options: RoutesOptions;

	/**
	 * @param options - The wiki's name, address, languages, pages and theme
	 * @throws TypeError when the base is not a fixed path, or a language is repeated or has an invalid code
	 */
	constructor(options: RoutesOptions) {
		checkOptions(options);
		this.#options = options;
	}

	/**
	 * Adds the wiki's addresses to a router. The app's own routes win over pages at the same address,
	 * whichever is mapped first.
	 *
	 * @param router - The app's router
	 * @example wiki.map(router);
	 */
	map(router: WikiRouter): void {
		mapRoutes(router, this.#options, RENDERERS);
	}
}
