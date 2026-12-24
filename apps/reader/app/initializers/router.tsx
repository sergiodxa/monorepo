/**
 * The reader's fetch-router: the global middleware chain (head requests, async context,
 * logging, form data, method override, session, auth, flags, language, cross-origin
 * protection, security headers, document assets, HTML rendering) and every route mapped to its
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RouterContext } from "remix/router";

import featureFlags from "@sdxc/flags/middleware/router";
import { Honeypot } from "@sdxc/honeypot";
import { honeypot } from "@sdxc/honeypot/middleware";
import { bodyLimit } from "@sdxc/http/middleware/body-limit";
import { headRequests } from "@sdxc/http/middleware/head-requests";
import { lazy } from "@sdxc/lazy-route";
import { log } from "@sdxc/logger/middleware";
import { previews } from "@sdxc/mail/previews";
import { securityHeaders } from "@sdxc/security-headers/middleware";
import { remixCsp } from "@sdxc/security-headers/remix";
import { trace } from "@sdxc/trace-context/middleware";
import { wellKnown } from "@sdxc/well-known/middleware";
import workersCache from "@sdxc/workers-cache/middleware";
import { cache as platformCache } from "cloudflare:workers";
import { env } from "cloudflare:workers";
import { asyncContext } from "remix/middleware/async-context";
import { cop } from "remix/middleware/cop";
import { csp } from "remix/middleware/csp";
import { formData } from "remix/middleware/form-data";
import { methodOverride } from "remix/middleware/method-override";
import { render } from "remix/middleware/render";
import { createMatcher } from "remix/route-pattern/match";
import { createRouter } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import agentRateLimit from "~/app/http/middleware/agent-rate-limit";
import documentShellAssets from "~/app/http/middleware/assets";
import auth, { getViewer } from "~/app/http/middleware/auth";
import i18n from "~/app/http/middleware/i18n";
import presentation from "~/app/http/middleware/presentation";
import publicPageCache from "~/app/http/middleware/public-page-cache";
import { createSessionMiddleware } from "~/app/http/middleware/session";
import supportDesk from "~/app/http/middleware/support-desk";
import visitReach from "~/app/http/middleware/visit-reach";
import { assetResolver } from "~/app/initializers/assets";
import { flags } from "~/app/initializers/flags";
import { SUPPORTED_LANGUAGES } from "~/app/initializers/i18n";
import { logger, logRenderFailure } from "~/app/initializers/logger";
import { mail } from "~/app/initializers/mail";
import { signaturesDirectory } from "~/app/initializers/web-bot-auth";
import requireAgent, { agentAccess } from "~/app/mcp/agent";
import { CONTENT_SECURITY_POLICY, SECURITY_POLICY } from "~/config/security-policy";
import { securityTxtEntry } from "~/config/security-txt";
import routes from "~/routes/web";

/**
 * Mapped ahead of every public landing or docs controller, so the edge keeps the
 * anonymous copy for the life of the deploy and a signed-in visitor is refused a
 * shared entry.
 */
const PUBLIC_PAGE_GUARDS = [publicPageCache()];

/**
 * The callback a publisher's hub delivers to, in the pattern language `cop()` matches
 * bypasses by. Both methods are named, since the verification arrives as a `GET`.
 */
const WEBSUB_CALLBACK = "/websub/{feedId}/{token}";

/** Tells a hub's delivery apart from every other request. */
const HUB_CALLBACK = createMatcher(routes.websub.action.pattern);

/**
 * The agent endpoint, in the pattern language `cop()` matches bypasses by. It states its
 * own provenance instead of a browser's: every call carries a bearer token this
 * deployment signed, and nothing there reads a cookie, so a client that happens to run
 */
const AGENT_ENDPOINT = "/mcp";

/**
 * Where the identity provider announces the end of one of its sessions. Its server is the
 * caller, and the notice is signed, so the signature is what says where it came from.
 */
const LOGOUT_NOTICE = "/webhooks/auth/logout";

/** Where the identity provider announces a deleted account, signed the way a logout notice is. */
const SECURITY_EVENTS = "/.well-known/security-events";

/**
 * Twice the subscription list an import accepts, so a file slightly over reaches the settings page
 * and is refused there by name.
 */
const MAX_BODY_BYTES = 2 * 1024 * 1024;

/** Enough for any signed notice, which names one person and one event. */
const MAX_NOTICE_BYTES = 16 * 1024;

/** The context a controller sees once the router's middleware has run. */
export type AppContext = RouterContext<ReturnType<typeof createWebRouter>>;

declare module "@remix-run/fetch-router" {
	/** Types `createAction` and `createController` with the context the router's chain builds. */
	interface RouterTypes {
		context: AppContext;
	}
}

/** What {@link createWebRouter} reads per request to build the session middleware. */
export interface WebRouterOptions {
	/** KV namespace backing session storage. */
	kv: KVNamespace;
	/** Secret used to sign the session cookie. */
	cookieSecret: string;
	/** Whether the session cookie should be marked `Secure`. */
	secure: boolean;
}

/**
 * Builds the app's fetch-router: global middleware, then every route mapped to its controller.
 *
 * @param options The session's storage, its signing secret and whether its cookie is `Secure`.
 * @returns The router the worker forwards every request to.
 */
export function createWebRouter(options: WebRouterOptions) {
	let router = createRouter({
		middleware: [
			/**
			 * Runs first so the session, the auth resolver, and cross-origin protection all see
			 * a plain `GET` and treat a `HEAD` probe exactly like the request behind it.
			 */
			headRequests(),
			asyncContext(),
			log(logger),
			/**
			 * Right after the log, so every event the request writes carries its trace id, and a
			 * caller that sent a `traceparent` finds this request's events under its own trace.
			 */
			trace(),
			/**
			 * While developing, answers `/_emails` with every mapped email in every supported
			 * language, ahead of the session and the security headers a preview needs neither of.
			 */
			previews(mail, {
				locales: SUPPORTED_LANGUAGES,
				enabled: import.meta.env.DEV,
				stylesheets: () => assetResolver.getStylesheets("resources/layouts/document.tsx"),
			}),
			/** The hub callback reads within a limit of its own and answers every delivery alike. */
			bodyLimit({
				maxBytes: (ctx) =>
					HUB_CALLBACK.match(ctx.url) ? Number.POSITIVE_INFINITY : MAX_BODY_BYTES,
			}),
			formData(),
			methodOverride(),
			createSessionMiddleware(options.kv, options.cookieSecret, options.secure),
			auth,
			/**
			 * After the session so an empty anonymous session still shares the edge copy, and a
			 * signed-in visitor is refused a public declaration instead of poisoning it.
			 */
			workersCache({ cache: () => platformCache }),
			/**
			 * Publishes `ctx.flags` on every surface. It stays after `auth` because the subject
			 * targeting is written against is the signed-in reader, and a rule that names one
			 * reader is the whole reason an evaluation carries a subject at all.
			 */
			featureFlags(flags, { context: () => ({ targetingKey: getViewer()?.id }) }),
			/** Stays after `auth`, whose viewer decides which language preference is in scope. */
			i18n,
			/**
			 * Reads how the document is painted before any controller runs, so the shell writes
			 * the reader's own scheme into the first byte rather than correcting a page that has
			 * already been painted in somebody else's.
			 */
			presentation,
			/**
			 * A publisher's hub is a cross-origin caller by construction, and a notification is
			 * exactly the unsafe cross-origin `POST` the default refusal is written to reject, so
			 * the callback states its own provenance instead: an unguessable token in the path an
			 */
			cop({
				insecureBypassPatterns: [WEBSUB_CALLBACK, AGENT_ENDPOINT, LOGOUT_NOTICE, SECURITY_EVENTS],
			}),
			/**
			 * Ahead of the renderer: Remix owns Content-Security-Policy and the request nonce;
			 * this package owns HSTS, Referrer-Policy and the rest.
			 */
			csp({
				policy: ({ nonce }) => remixCsp(CONTENT_SECURITY_POLICY, nonce),
			}),
			securityHeaders(SECURITY_POLICY),
			/**
			 * Inside the security headers, so `/.well-known/security.txt` and the Web Bot Auth key
			 * directory are served under the same policy as every other response.
			 */
			wellKnown({
				"security.txt": securityTxtEntry,
				"http-message-signatures-directory": signaturesDirectory,
			}),
			/**
			 * After Remix CSP, whose nonce it publishes on `ctx.assets` for the document's inline
			 * import map, and before the renderer, so every page reads one lookup.
			 */
			documentShellAssets,
			render({ assets: assetResolver, onError: logRenderFailure }),
			/**
			 * Last, so it measures the request as every middleware above left it and can draw the
			 * page that refuses one. Nothing a visitor sends reaches a controller around it.
			 */
			visitReach,
		],
		defaultHandler,
	});

	/**
	 * Mapped one leaf at a time: handing `router.map` a nested route map throws, so a group
	 * such as `feeds` is spread across calls rather than passed whole.
	 */
	router.map(
		routes.home,
		lazy(() => import("~/app/http/controllers/home"), PUBLIC_PAGE_GUARDS),
	);
	router.map(
		routes.auth,
		lazy(() => import("~/app/http/controllers/auth")),
	);
	router.map(
		routes.supportVisit,
		lazy(() => import("~/app/http/controllers/support-visit")),
	);
	router.map(
		routes.webhooks.auth.logout,
		lazy(() => import("~/app/http/controllers/webhooks/auth/logout")),
	);
	router.map(
		routes.securityEvents,
		lazy(
			() => import("~/app/http/controllers/security-events"),
			[bodyLimit({ maxBytes: MAX_NOTICE_BYTES })],
		),
	);
	router.map(
		routes.logout,
		lazy(() => import("~/app/http/controllers/logout")),
	);
	router.map(
		routes.reading,
		lazy(() => import("~/app/http/controllers/reading")),
	);
	router.map(
		routes.feed,
		lazy(() => import("~/app/http/controllers/feed")),
	);
	router.map(
		routes.folder,
		lazy(() => import("~/app/http/controllers/folders/show")),
	);
	router.map(
		routes.post,
		lazy(() => import("~/app/http/controllers/post")),
	);
	router.map(
		routes.folders.create,
		lazy(() => import("~/app/http/controllers/folders/create")),
	);
	router.map(
		routes.folders.rename,
		lazy(() => import("~/app/http/controllers/folders/rename")),
	);
	router.map(
		routes.folders.delete,
		lazy(() => import("~/app/http/controllers/folders/delete")),
	);
	router.map(
		routes.folders.file,
		lazy(() => import("~/app/http/controllers/folders/file")),
	);
	router.map(
		routes.saved,
		lazy(() => import("~/app/http/controllers/saved")),
	);
	router.map(
		routes.tag,
		lazy(() => import("~/app/http/controllers/tags/show")),
	);
	router.map(
		routes.tags.create,
		lazy(() => import("~/app/http/controllers/tags/create")),
	);
	router.map(
		routes.tags.rename,
		lazy(() => import("~/app/http/controllers/tags/rename")),
	);
	router.map(
		routes.tags.delete,
		lazy(() => import("~/app/http/controllers/tags/delete")),
	);
	router.map(
		routes.tags.apply,
		lazy(() => import("~/app/http/controllers/tags/apply")),
	);
	router.map(
		routes.tags.remove,
		lazy(() => import("~/app/http/controllers/tags/remove")),
	);
	router.map(
		routes.rules,
		lazy(() => import("~/app/http/controllers/rules/manage")),
	);
	router.map(
		routes.rule.update,
		lazy(() => import("~/app/http/controllers/rules/update")),
	);
	router.map(
		routes.rule.delete,
		lazy(() => import("~/app/http/controllers/rules/delete")),
	);
	router.map(
		routes.rule.apply,
		lazy(() => import("~/app/http/controllers/rules/apply")),
	);
	router.map(
		routes.searches.create,
		lazy(() => import("~/app/http/controllers/searches/save")),
	);
	router.map(
		routes.searches.delete,
		lazy(() => import("~/app/http/controllers/searches/forget")),
	);
	router.map(
		routes.feeds.pin,
		lazy(() => import("~/app/http/controllers/feeds/pin")),
	);
	router.map(
		routes.feeds.unfollow,
		lazy(() => import("~/app/http/controllers/feeds/unfollow")),
	);
	router.map(
		routes.feeds.refresh,
		lazy(() => import("~/app/http/controllers/feeds/refresh")),
	);
	router.map(
		routes.items.read,
		lazy(() => import("~/app/http/controllers/items/read")),
	);
	router.map(
		routes.items.save,
		lazy(() => import("~/app/http/controllers/items/save")),
	);
	router.map(
		routes.items.open,
		lazy(() => import("~/app/http/controllers/items/open")),
	);
	router.map(
		routes.readAll,
		lazy(() => import("~/app/http/controllers/read-all")),
	);
	router.map(
		routes.feeds.refreshAll,
		lazy(() => import("~/app/http/controllers/feeds/refresh-all")),
	);
	router.map(
		routes.feeds.read,
		lazy(() => import("~/app/http/controllers/feeds/read")),
	);
	router.map(
		routes.feeds.velocity,
		lazy(() => import("~/app/http/controllers/feeds/velocity")),
	);
	router.map(
		routes.feeds.export,
		lazy(() => import("~/app/http/controllers/feeds/export")),
	);
	router.map(
		routes.dataExport,
		lazy(() => import("~/app/http/controllers/data-export")),
	);
	router.map(
		routes.feeds.import,
		lazy(() => import("~/app/http/controllers/feeds/import")),
	);
	router.map(
		routes.sidebar.feeds,
		lazy(() => import("~/app/http/controllers/sidebar")),
	);
	router.map(
		routes.settings,
		lazy(() => import("~/app/http/controllers/settings")),
	);
	router.map(
		routes.appearance,
		lazy(() => import("~/app/http/controllers/appearance")),
	);
	router.map(
		routes.feeds.notify,
		lazy(() => import("~/app/http/controllers/feeds/notify")),
	);
	router.map(
		routes.notifications.channels,
		lazy(() => import("~/app/http/controllers/notifications/channels")),
	);
	router.map(
		routes.notifications.quietHours,
		lazy(() => import("~/app/http/controllers/notifications/quiet-hours")),
	);
	router.map(
		routes.notifications.devices,
		lazy(() => import("~/app/http/controllers/notifications/devices")),
	);
	router.map(
		routes.notifications.forget,
		lazy(() => import("~/app/http/controllers/notifications/forget")),
	);
	router.map(
		routes.notifications.timeZone,
		lazy(() => import("~/app/http/controllers/notifications/time-zone")),
	);
	router.map(
		routes.billing.checkout,
		lazy(() => import("~/app/http/controllers/billing/checkout")),
	);
	router.map(
		routes.billing.portal,
		lazy(() => import("~/app/http/controllers/billing/portal")),
	);
	router.map(
		routes.webhooks.billing,
		lazy(() => import("~/app/http/controllers/webhooks/billing")),
	);
	router.map(
		routes.feeds.linkParameters,
		lazy(() => import("~/app/http/controllers/feeds/link-parameters")),
	);
	/**
	 * The agent surface. A browser's `GET` renders the page explaining how to connect; an
	 * agent's `POST` is answered by the protocol handler, behind the credential middleware
	 * that turns a token into one reader, the access its tier and scope bind, and the burst
	 */
	router.map(
		routes.mcp.index,
		lazy(() => import("~/app/http/controllers/mcp")),
	);
	router.map(
		routes.mcpMetadata,
		lazy(() => import("~/app/http/controllers/mcp-metadata")),
	);
	router.map(routes.mcp.action, {
		middleware: [requireAgent, agentAccess, agentRateLimit(env)],
		/**
		 * Imported here rather than through `lazy()`, because `requireAgent` publishes the agent
		 * the handlers read, so this stays an action object, whose `handler` must be a function.
		 */
		handler: async (ctx) => (await import("~/app/initializers/mcp")).default.fetch(ctx),
	});
	router.map(
		routes.tokens.create,
		lazy(() => import("~/app/http/controllers/tokens/mint")),
	);
	router.map(
		routes.tokens.revoke,
		lazy(() => import("~/app/http/controllers/tokens/revoke")),
	);
	router.map(
		routes.media,
		lazy(() => import("~/app/http/controllers/media")),
	);
	router.map(
		routes.websub,
		lazy(() => import("~/app/http/controllers/websub")),
	);
	router.map(
		routes.unsubscribe,
		lazy(() => import("~/app/http/controllers/unsubscribe")),
	);
	router.map(
		routes.health,
		lazy(() => import("~/app/http/controllers/health")),
	);
	router.map(
		routes.marketing.feature,
		lazy(() => import("~/app/http/controllers/marketing/feature"), PUBLIC_PAGE_GUARDS),
	);
	router.map(
		routes.marketing.useCase,
		lazy(() => import("~/app/http/controllers/marketing/use-case"), PUBLIC_PAGE_GUARDS),
	);
	router.map(
		routes.marketing.comparison,
		lazy(() => import("~/app/http/controllers/marketing/comparison"), PUBLIC_PAGE_GUARDS),
	);
	router.map(
		routes.docs.index,
		lazy(() => import("~/app/http/controllers/docs/index"), PUBLIC_PAGE_GUARDS),
	);
	router.map(
		routes.docs.show,
		lazy(() => import("~/app/http/controllers/docs/show"), PUBLIC_PAGE_GUARDS),
	);
	router.map(
		routes.docs.feedback,
		lazy(() => import("~/app/http/controllers/docs/feedback")),
	);
	/**
	 * The support form, behind honeypot fields and the support desk. The honeypot keys off
	 * the session secret under its own label, so it needs no secret of its own; a refused
	 * submission reaches the controller, which answers a filled trap like a success.
	 */
	router.map(
		routes.support,
		lazy(
			() => import("~/app/http/controllers/support"),
			[
				honeypot(new Honeypot({ secret: `honeypot:${options.cookieSecret}` }), {
					onFailure: () => null,
				}),
				supportDesk(),
			],
		),
	);
	router.map(
		routes.devLogin,
		lazy(() => import("~/app/http/controllers/dev-login")),
	);

	return router;
}
