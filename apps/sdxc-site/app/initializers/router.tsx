/**
 * The site's fetch-router: the global middleware stack (head requests, async context, logging
 * and tracing, form data, cross-origin protection, security headers, document assets, HTML
 * rendering) and every route mapped onto its controller. The worker builds it per request and
 * the router tests drive it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RouterContext } from "remix/router";

import { assets } from "@sdxc/assets-middleware";
import { honeypot } from "@sdxc/honeypot/middleware";
import { bodyLimit } from "@sdxc/http/middleware/body-limit";
import { headRequests } from "@sdxc/http/middleware/head-requests";
import { lazy } from "@sdxc/lazy-route";
import { log } from "@sdxc/logger/middleware";
import mail from "@sdxc/mail/middleware";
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
import remixStyles from "~/app/http/middleware/remix-styles";
import socialCards from "~/app/http/middleware/social-cards";
import { assetResolver } from "~/app/initializers/assets";
import { honeypot as contactHoneypot } from "~/app/initializers/honeypot";
import { logger } from "~/app/initializers/logger";
import { mail as emailRegistry } from "~/app/initializers/mail";
import { transport } from "~/app/initializers/mail-transport";
import { MAIL_FROM } from "~/config/constants";
import { CONTENT_SECURITY_POLICY, SECURITY_POLICY } from "~/config/security-policy";
import routes from "~/routes/web";

/** Room for the files the demos read and a sponsorship notice. */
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
 * Builds the HTTP router. `headRequests()` leads the chain so a `HEAD` probe reads like its
 * `GET` to every later step. Each route is mapped on its own through `lazy()`, since
 * `router.map` throws on a nested route group, so a request imports only its controller.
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
			remixStyles(),
			socialCards((request): Promise<Response> => router.fetch(request)),
			userAgent(),
			bodyLimit({ maxBytes: MAX_BODY_BYTES }),
			formData(),
			/** The CSP report endpoint takes the browser's own report POSTs and reads no cookie. */
			cop({ insecureBypassPatterns: [routes.cspReports.href()] }),
			/**
			 * Right before the assets and the renderer: Remix owns CSP; this package owns the
			 * rest. `cspPatch` wraps so the import map's hash can join `script-src` after the
			 * fact.
			 */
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
		/** Loaded on the first unmatched request, so a worker starts without the document. */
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
		routes.docs.index,
		lazy(() => import("~/app/http/controllers/docs-index")),
	);
	router.map(
		routes.docs.changelog,
		lazy(() => import("~/app/http/controllers/changelog")),
	);
	/**
	 * Mapped ahead of the guide route, whose `*slug` would otherwise read `contact` as a guide.
	 * The honeypot hands every failure to the controller, which thanks a filled trap without
	 * sending, and the mailer is built only for this route, the one place the site sends mail.
	 */
	router.map(
		routes.docs.contact,
		lazy(
			() => import("~/app/http/controllers/docs-contact"),
			[
				honeypot(contactHoneypot, { onFailure: () => null }),
				mail({ transport, from: MAIL_FROM, mail: emailRegistry }),
			],
		),
	);
	router.map(
		routes.docs.show,
		lazy(() => import("~/app/http/controllers/docs-show")),
	);
	router.map(
		routes.docsFeedback,
		lazy(() => import("~/app/http/controllers/docs-feedback")),
	);
	router.map(
		routes.pkg.index,
		lazy(() => import("~/app/http/controllers/pkg/index")),
	);
	router.map(
		routes.pkg.show,
		lazy(() => import("~/app/http/controllers/pkg/show")),
	);
	router.map(
		routes.pkg.api,
		lazy(() => import("~/app/http/controllers/pkg/api")),
	);
	router.map(
		routes.pkg.list,
		lazy(() => import("~/app/http/controllers/pkg/list")),
	);
	router.map(
		routes.pkg.item,
		lazy(() => import("~/app/http/controllers/pkg/item")),
	);
	router.map(
		routes.legacyApi.api,
		lazy(() => import("~/app/http/controllers/legacy-api").then((it) => it.legacyApi)),
	);
	router.map(
		routes.legacyApi.packages,
		lazy(() => import("~/app/http/controllers/legacy-api").then((it) => it.legacyPackages)),
	);
	router.map(
		routes.philosophy,
		lazy(() => import("~/app/http/controllers/philosophy")),
	);
	router.map(
		routes.showcase.index,
		lazy(() => import("~/app/http/controllers/showcase/index")),
	);
	router.map(
		routes.showcase.show,
		lazy(() => import("~/app/http/controllers/showcase/show")),
	);
	router.map(
		routes.showcase.demo,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.showDemo)),
	);
	router.map(
		routes.showcase.demoAction,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.submitDemo)),
	);
	router.map(
		routes.showcase.demoFrame,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.demoFrame)),
	);
	router.map(
		routes.showcase.demoStream,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.demoStream)),
	);
	router.map(
		routes.showcase.demoFile,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.demoFile)),
	);
	router.map(
		routes.showcase.media,
		lazy(() => import("~/app/http/controllers/showcase/demo").then((it) => it.demoMedia)),
	);
	router.map(
		routes.security,
		lazy(() => import("~/app/http/controllers/security")),
	);
	router.map(
		routes.maintenance,
		lazy(() => import("~/app/http/controllers/maintenance")),
	);
	router.map(
		routes.sponsors,
		lazy(() => import("~/app/http/controllers/sponsors")),
	);
	router.map(
		routes.sponsorsWebhook,
		lazy(() => import("~/app/http/controllers/sponsors-webhook")),
	);

	router.map(
		routes.frames.preview,
		lazy(() => import("~/app/http/controllers/frame-preview")),
	);
	router.map(
		routes.frames.example,
		lazy(() => import("~/app/http/controllers/frame-preview").then((it) => it.frameExample)),
	);
	router.map(
		routes.frames.utility,
		lazy(() => import("~/app/http/controllers/frame-preview").then((it) => it.frameUtilityExample)),
	);
	router.map(
		routes.frames.guide,
		lazy(() => import("~/app/http/controllers/frame-preview").then((it) => it.frameGuideDemo)),
	);
	router.map(
		routes.frames.icon,
		lazy(() => import("~/app/http/controllers/frame-icon")),
	);
	router.map(
		routes.frames.face,
		lazy(() => import("~/app/http/controllers/frame-face")),
	);
	router.map(
		routes.frames.latestRelease,
		lazy(() => import("~/app/http/controllers/live-frames").then((it) => it.latestReleaseFrame)),
	);
	router.map(
		routes.frames.sponsors,
		lazy(() => import("~/app/http/controllers/live-frames").then((it) => it.sponsorsFrame)),
	);
	router.map(
		routes.frames.sponsorRoster,
		lazy(() => import("~/app/http/controllers/live-frames").then((it) => it.sponsorRosterFrame)),
	);
	router.map(
		routes.frames.pastSponsors,
		lazy(() => import("~/app/http/controllers/live-frames").then((it) => it.pastSponsorsFrame)),
	);
	router.map(
		routes.frames.changelog,
		lazy(() => import("~/app/http/controllers/live-frames").then((it) => it.changelogFrame)),
	);
	router.map(
		routes.examples.visit,
		lazy(() => import("~/app/http/controllers/examples").then((it) => it.exampleVisit)),
	);
	router.map(
		routes.examples.submit,
		lazy(() => import("~/app/http/controllers/examples").then((it) => it.exampleSubmit)),
	);
	router.map(
		routes.llms,
		lazy(() => import("~/app/http/controllers/llms")),
	);
	router.map(
		routes.sitemap,
		lazy(() => import("~/app/http/controllers/sitemap")),
	);
	router.map(
		routes.feed,
		lazy(() => import("~/app/http/controllers/feed")),
	);
	router.map(
		routes.searchIndex,
		lazy(() => import("~/app/http/controllers/search-index")),
	);
	router.map(
		routes.search,
		lazy(() => import("~/app/http/controllers/search")),
	);
	router.map(
		routes.searchFrame,
		lazy(() => import("~/app/http/controllers/search-frame")),
	);

	/** One address answers both halves of the endpoint: the page, and the protocol. */
	router.map(
		routes.mcp,
		lazy(() => import("~/app/http/controllers/mcp")),
	);
	router.post(
		routes.mcp.pattern,
		lazy(() => import("~/app/http/controllers/mcp").then((it) => it.mcpEndpoint)),
	);
	router.map(
		routes.cspReports,
		lazy(() => import("~/app/http/controllers/csp-reports")),
	);
	router.map(
		routes.health,
		lazy(() => import("~/app/http/controllers/health")),
	);
	router.map(
		routes.schemas.index,
		lazy(() => import("~/app/http/controllers/schemas/index")),
	);
	router.map(
		routes.schemas.health,
		lazy(() => import("~/app/http/controllers/schemas/health")),
	);
	router.map(
		routes.schemas.pixelArt,
		lazy(() => import("~/app/http/controllers/schemas/pixel-art")),
	);
	router.map(
		routes.schemas.kitConfig,
		lazy(() => import("~/app/http/controllers/schemas/kit-config")),
	);
	router.map(
		routes.schemas.kitLock,
		lazy(() => import("~/app/http/controllers/schemas/kit-lock")),
	);
	router.map(
		routes.robots,
		lazy(() => import("~/app/http/controllers/robots")),
	);
	router.map(
		routes.stats,
		lazy(() => import("~/app/http/controllers/stats")),
	);
	router.map(
		routes.legacyDemos.gallery,
		lazy(() => import("~/app/http/controllers/legacy-demos").then((it) => it.legacyGallery)),
	);
	router.map(
		routes.legacyDemos.apps,
		lazy(() => import("~/app/http/controllers/legacy-demos").then((it) => it.legacyApps)),
	);
	router.map(
		routes.legacyDemos.app,
		lazy(() => import("~/app/http/controllers/legacy-demos").then((it) => it.legacyApp)),
	);
	router.map(
		routes.legacyDemos.docs,
		lazy(() => import("~/app/http/controllers/legacy-demos").then((it) => it.legacyDocs)),
	);
	router.map(
		routes.legacyDemos.docsFrame,
		lazy(() => import("~/app/http/controllers/legacy-demos").then((it) => it.legacyDocsFrame)),
	);
	router.map(
		routes.legacyDemos.media,
		lazy(() => import("~/app/http/controllers/legacy-demos").then((it) => it.legacyMedia)),
	);
	router.map(
		routes.legacyDemos.landing,
		lazy(() => import("~/app/http/controllers/legacy-demos").then((it) => it.legacyLanding)),
	);

	return router;
}
