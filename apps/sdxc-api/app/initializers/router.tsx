/**
 * HTTP router for the micro-APIs Worker: logging, x402 seller, security headers,
 * document assets and every free or priced route.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RouterContext } from "remix/router";

import { assets } from "@sdxc/assets-middleware";
import getClientIP from "@sdxc/get-client-ip/middleware";
import { bodyLimit } from "@sdxc/http/middleware/body-limit";
import { headRequests } from "@sdxc/http/middleware/head-requests";
import { lazy } from "@sdxc/lazy-route";
import { log } from "@sdxc/logger/middleware";
import { securityHeaders } from "@sdxc/security-headers/middleware";
import { remixCsp } from "@sdxc/security-headers/remix";
import { trace } from "@sdxc/trace-context/middleware";
import { x402 } from "@sdxc/x402/middleware";
import { asyncContext } from "remix/middleware/async-context";
import { csp, getCspNonce } from "remix/middleware/csp";
import { render } from "remix/middleware/render";
import { createRouter } from "remix/router";

import { operationRateLimit } from "~/app/http/middleware/operation-rate-limit";
import { readBodyBeforePayment } from "~/app/http/middleware/read-body-before-payment";
import { requireMcpToolPayment } from "~/app/http/middleware/require-mcp-tool-payment";
import { requireOperationPayment } from "~/app/http/middleware/require-operation-payment";
import { assetResolver } from "~/app/initializers/assets";
import { logger } from "~/app/initializers/logger";
import { sellerConfig } from "~/app/initializers/x402";
import { CONTENT_SECURITY_POLICY, SECURITY_POLICY } from "~/config/security-policy";
import routes from "~/routes/web";

/** Room for a book of a dozen full-length chapters, the largest input an operation takes. */
const MAX_BODY_BYTES = 8 * 1024 * 1024;

/** The context a controller sees once the router's middleware has run. */
export type AppContext = RouterContext<ReturnType<typeof createWebRouter>>;

declare module "@remix-run/fetch-router" {
	/** Types `createAction` with the context the router's chain builds. */
	interface RouterTypes {
		context: AppContext;
	}
}

/**
 * Builds the HTTP router. Free routes (`/`, `/og.png`, `/v1`, `/health`) need no
 * payment; `/v1/*id` and priced MCP tool calls collect through x402.
 */
export function createWebRouter() {
	let router = createRouter({
		middleware: [
			headRequests(),
			asyncContext(),
			log(logger),
			trace(),
			getClientIP(),
			/** Ahead of the payment, so a request over the limit is never charged. */
			bodyLimit({
				maxBytes: MAX_BODY_BYTES,
				refuse: () => Response.json({ error: "too_large" }, { status: 413 }),
			}),
			x402(sellerConfig()),
			csp({
				policy: ({ nonce }) => remixCsp(CONTENT_SECURITY_POLICY, nonce),
				filter: () => true,
			}),
			securityHeaders(SECURITY_POLICY),
			assets(assetResolver, {
				stylesheets: "resources/layouts/document.tsx",
				script: "bootstrap/browser.ts",
				nonce: (ctx) => getCspNonce(ctx),
			}),
			render({ assets: assetResolver }),
		],
	});

	router.map(
		routes.home,
		lazy(() => import("~/app/http/controllers/home")),
	);
	router.map(
		routes.og,
		lazy(() => import("~/app/http/controllers/og")),
	);
	router.map(
		routes.catalog,
		lazy(() => import("~/app/http/controllers/catalog")),
	);
	router.map(
		routes.health,
		lazy(() => import("~/app/http/controllers/health")),
	);
	router.map(
		routes.mcp,
		lazy(
			() =>
				import("~/app/initializers/mcp").then((it) => (ctx: AppContext) => it.default.fetch(ctx)),
			[operationRateLimit(), readBodyBeforePayment, requireMcpToolPayment],
		),
	);
	router.map(
		routes.operation,
		lazy(
			() => import("~/app/http/controllers/operation"),
			[operationRateLimit(), readBodyBeforePayment, requireOperationPayment],
		),
	);

	return router;
}
