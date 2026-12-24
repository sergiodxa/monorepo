/**
 * The dungeon-game fetch-router: request logging and tracing, then the page chain (cross-origin
 * protection, CSP with its nonce, security headers, document assets and HTML rendering), and
 * every route mapped onto its controller through `lazy()`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RouterContext } from "remix/router";

import { assets } from "@sdxc/assets-middleware";
import { lazy } from "@sdxc/lazy-route";
import { log } from "@sdxc/logger/middleware";
import { securityHeaders } from "@sdxc/security-headers/middleware";
import { remixCsp } from "@sdxc/security-headers/remix";
import { trace } from "@sdxc/trace-context/middleware";
import { asyncContext } from "remix/middleware/async-context";
import { cop } from "remix/middleware/cop";
import { csp, getCspNonce } from "remix/middleware/csp";
import { render } from "remix/middleware/render";
import { createRouter } from "remix/router";

import { assetResolver } from "~/app/initializers/assets";
import { logger } from "~/app/initializers/logger";
import { wiki } from "~/app/initializers/wiki";
import { policyFor, SECURITY_POLICY } from "~/config/security-policy";
import routes from "~/routes/web";

/** The context a controller sees once the router's middleware has run. */
export type AppContext = RouterContext<ReturnType<typeof createWebRouter>>;

declare module "@remix-run/fetch-router" {
	/** Types `createAction` and `createController` with the context the router's chain builds. */
	interface RouterTypes {
		context: AppContext;
	}
}

/**
 * Builds the router the Worker forwards each request to. The game keeps every piece of state in
 * the player's browser, so the chain carries no session, database or form parsing.
 */
export function createWebRouter() {
	let router = createRouter({
		middleware: [
			asyncContext(),
			log(logger),
			trace(),
			cop(),
			csp({
				policy: ({ context, nonce }) => remixCsp(policyFor(context.url.pathname), nonce),
			}),
			securityHeaders(SECURITY_POLICY),

			/**
			 * Resolves the document's stylesheets and client entry once per request, as
			 * `ctx.assets`, with the CSP nonce its import map carries.
			 */
			assets(assetResolver, {
				stylesheets: "resources/layouts/document.tsx",
				script: "bootstrap/browser.ts",
				nonce: (ctx) => getCspNonce(ctx),
			}),
			render({ assets: assetResolver }),
		],
	});

	router.map(
		routes.game,
		lazy(() => import("~/app/http/controllers/game")),
	);
	router.map(
		routes.health,
		lazy(() => import("~/app/http/controllers/health")),
	);
	router.map(
		routes.wikiLogo,
		lazy(() => import("~/app/http/controllers/wiki-logo")),
	);
	router.map(
		routes.enemyPicture,
		lazy(() => import("~/app/http/controllers/enemy-picture")),
	);
	router.map(
		routes.itemPicture,
		lazy(() => import("~/app/http/controllers/item-picture")),
	);
	router.map(
		routes.version,
		lazy(() => import("~/app/http/controllers/version")),
	);

	wiki.map(router);

	return router;
}
