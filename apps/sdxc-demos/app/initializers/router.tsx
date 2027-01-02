/**
 * The demo host's fetch-router: the same document middleware the pages need, and every
 * demo route mapped onto its controller. The worker builds it per request after the
 * burst flag is checked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RouterContext } from "remix/router";

import { assets } from "@sdxc/assets-middleware";
import { bodyLimit } from "@sdxc/http/middleware/body-limit";
import { headRequests } from "@sdxc/http/middleware/head-requests";
import { lazy } from "@sdxc/lazy-route";
import { log } from "@sdxc/logger/middleware";
import { cspPatch } from "@sdxc/security-headers/csp-patch";
import { securityHeaders } from "@sdxc/security-headers/middleware";
import { remixCsp } from "@sdxc/security-headers/remix";
import { trace } from "@sdxc/trace-context/middleware";
import { trailingSlash } from "@sdxc/trailing-slash-middleware";
import { userAgent } from "@sdxc/user-agent/middleware";
import { asyncContext } from "remix/middleware/async-context";
import { cop } from "remix/middleware/cop";
import { csp } from "remix/middleware/csp";
import { formData } from "remix/middleware/form-data";
import { render } from "remix/middleware/render";
import { createRouter } from "remix/router";

import canonicalHost from "~/app/http/middleware/canonical-host";
import frameTransforms from "~/app/http/middleware/frame-transforms";
import importMapHash from "~/app/http/middleware/import-map-hash";
import { assetResolver } from "~/app/initializers/assets";
import { logger } from "~/app/initializers/logger";
import { CONTENT_SECURITY_POLICY, SECURITY_POLICY } from "~/config/security-policy";
import routes from "~/routes/web";

/** Room for the files the demos read. */
const MAX_BODY_BYTES = 1024 * 1024;

/** The context a controller sees once the router's middleware has run. */
export type AppContext = RouterContext<ReturnType<typeof createWebRouter>>;

declare module "@remix-run/fetch-router" {
	/** Types `createAction` and `createController` with the context the router's chain builds. */
	interface RouterTypes {
		context: AppContext;
	}
}

/**
 * Builds the HTTP router. Each route is mapped through `lazy()`, so a request imports
 * only the controller it reaches.
 *
 * @returns The configured router the worker forwards requests to.
 */
export function createWebRouter() {
	let router = createRouter({
		middleware: [
			headRequests(),
			asyncContext(),
			log(logger),
			trace(),
			canonicalHost(),
			trailingSlash(),
			frameTransforms(),
			userAgent(),
			bodyLimit({ maxBytes: MAX_BODY_BYTES }),
			formData(),
			cop(),
			cspPatch(),
			csp({
				reportOnlyPolicy: ({ nonce }) => remixCsp(CONTENT_SECURITY_POLICY, nonce),
				reportingEndpoints: { csp: "/reports/csp" },
			}),
			securityHeaders(SECURITY_POLICY),
			assets(assetResolver, {
				stylesheets: "resources/layouts/document.tsx",
				script: "bootstrap/browser.ts",
			}),
			importMapHash(),
			render({ assets: assetResolver }),
		],
		async defaultHandler(context) {
			let { default: notFound } = await import("~/app/http/controllers/default-handler");
			return notFound(context);
		},
	});

	router.map(
		routes.home,
		lazy(() => import("~/app/http/controllers/home")),
	);
	router.map(
		routes.health,
		lazy(() => import("~/app/http/controllers/health")),
	);
	router.map(
		routes.robots,
		lazy(() => import("~/app/http/controllers/robots")),
	);
	router.map(
		routes.media,
		lazy(() => import("~/app/http/controllers/demo-media")),
	);
	router.map(
		routes.demo,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.showDemo)),
	);
	router.map(
		routes.demoAction,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.submitDemo)),
	);
	router.map(
		routes.demoFrame,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.demoFrame)),
	);
	router.map(
		routes.demoStream,
		lazy(() => import("~/app/http/controllers/demo-apps/stream")),
	);
	router.map(
		routes.demoFile,
		lazy(() => import("~/app/http/controllers/demo-apps/file")),
	);
	return router;
}
