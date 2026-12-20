/**
 * Cloudflare Worker entry point for civitas. Its single `fetch` handler builds the web router
 * and forwards the request; the Worker serves the game's page and assets while the simulation
 * itself runs in the visitor's browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createWebRouter } from "~/app/initializers/router";

export default {
	/** Answers a request through the router. */
	async fetch(request: Request) {
		let router = createWebRouter();
		return await router.fetch(request);
	},
} satisfies ExportedHandler<Cloudflare.Env>;
