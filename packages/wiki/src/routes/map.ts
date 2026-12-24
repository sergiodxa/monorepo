/**
 * Puts a wiki's addresses on an app's router. Its pages are matched by a wildcard, the least specific
 * route there is, so the app's own routes answer first whichever is mapped before the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Router } from "@remix-run/fetch-router";

import type { WikiOptions } from "../contracts.js";

import { createAddresses } from "../addresses.js";

import type { Renderers } from "./respond.js";

import { createResponder } from "./respond.js";

/** The part of a router a wiki uses, so that one with any context fits. */
export interface WikiRouter extends Pick<Router<any>, "get"> {}

/**
 * Maps `GET`, which the router also answers `HEAD` with. At `/` the wildcard alone matches the home page,
 * which leaves an exact `/` to the app.
 *
 * @param router - The app's router
 * @param options - The wiki's options, already checked
 * @param renderers - What renders a page's text and draws a screen
 */
export function mapRoutes(router: WikiRouter, options: WikiOptions, renderers: Renderers): void {
	let respond = createResponder(options, renderers);
	let { base } = createAddresses({ base: options.base, fallback: options.language.code });

	/** What the app's middleware publishes is for its document; the wiki reads only the request. */
	let routes: Pick<Router, "get"> = router;

	if (base !== "") routes.get(base, respond);
	routes.get(`${base}/*path`, respond);
}
