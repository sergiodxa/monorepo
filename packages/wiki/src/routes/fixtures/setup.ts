/**
 * A wiki on a router for the tests of the routes, with stand-ins for the article renderer and the theme
 * that keep what they were given.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware, RequestContext } from "@remix-run/fetch-router";

import { createRouter } from "@remix-run/fetch-router";
import { createLogger } from "@sdxc/logger";
import { log } from "@sdxc/logger/middleware";
import { success } from "@sdxc/result";

import type { Screen, WikiDocument, WikiOptions } from "../../contracts.js";
import type { Renderers } from "../frame.js";

import { en, es } from "../../localization/index.js";
import { mapRoutes } from "../map.js";

import { memorySource } from "./memory-source.js";

/** Everything a test reads after a request. */
export function setup(
	options: Partial<WikiOptions> = {},
	replaced: Partial<Renderers> = {},
	middleware: Middleware<any>[] = [],
) {
	let screens: Screen[] = [];
	let documents: WikiDocument[] = [];
	let records: Record<string, unknown>[] = [];
	let logger = createLogger({ service: "test", sink: (record) => void records.push(record) });
	let router = createRouter({ middleware: [log(logger), ...middleware] });

	function map(): void {
		mapRoutes(
			router,
			{
				name: "Test Wiki",
				base: "/wiki",
				language: en,
				translations: [es],
				source: memorySource(),
				version: "build-1",
				render(_context: RequestContext, document, init) {
					documents.push(document);
					return new Response(`<h1>${document.title}</h1>`, init);
				},
				...options,
			},
			{
				renderArticle: async (page) =>
					success({
						content: page.body,
						infobox: null,
						see: null,
						navBoxes: null,
						facts: [],
						contents: [],
						description: `About ${page.title}`,
					}),
				renderScreen(screen) {
					screens.push(screen);
					return success(screen.template);
				},
				...replaced,
			},
		);
	}

	function get(path: string, init?: RequestInit): Promise<Response> {
		return router.fetch(`https://game.com${path}`, init);
	}

	return { router, map, get, screens, documents, records };
}
