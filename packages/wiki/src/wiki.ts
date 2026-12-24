/**
 * The wiki an app installs: one configured instance that puts its pages on the app's router. The app keeps
 * its router, document and headers, and the wiki answers the addresses below its base.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WikiOptions } from "./contracts.js";
import type { WikiRouter } from "./routes/map.js";

import { renderArticle } from "./article/render-article.js";
import { mapRoutes } from "./routes/map.js";
import { checkOptions } from "./routes/options.js";
import { renderScreen } from "./theme/index.js";

/**
 * A wiki, configured once when the app starts.
 *
 * @example let wiki = new Wiki({ name: "Caves", base: "/wiki", language: en, source, render });
 */
export class Wiki {
	/** What it was configured with, which the checker reads. */
	readonly options: WikiOptions;

	/**
	 * @param options - The wiki's name, address, languages, pages and theme
	 * @throws TypeError when the base is not a fixed path, or a language is repeated or has an invalid code
	 */
	constructor(options: WikiOptions) {
		checkOptions(options);
		this.options = options;
	}

	/**
	 * Adds the wiki's addresses to a router. The app's own routes win over pages at the same address,
	 * whichever is mapped first.
	 *
	 * @param router - The app's router
	 * @example wiki.map(router);
	 */
	map(router: WikiRouter): void {
		mapRoutes(router, this.options, { renderArticle, renderScreen });
	}
}
