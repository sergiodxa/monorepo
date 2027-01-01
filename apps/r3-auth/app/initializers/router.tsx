/**
 * The authorization server's fetch-router: the global middleware chain every request passes
 * through, and every route mapped onto its controller through `lazy()`, so a cold isolate
 * imports only the controller a request reaches while the URL surface stays complete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Billing } from "@sdxc/billing";
import type { QueuedEmail, Transport } from "@sdxc/mail";
import type { MediaSafety } from "@sdxc/media-safety";
import type { Database as DataTable } from "remix/data-table";
import type { RouterContext } from "remix/router";

import { assets } from "@sdxc/assets-middleware";
import billing from "@sdxc/billing/middleware";
import { models } from "@sdxc/data-model/router";
import { database } from "@sdxc/database-middleware";
import getClientIP from "@sdxc/get-client-ip/middleware";
import { bodyLimit } from "@sdxc/http/middleware/body-limit";
import { headRequests } from "@sdxc/http/middleware/head-requests";
import { lazy } from "@sdxc/lazy-route";
import { log } from "@sdxc/logger/middleware";
import mailer from "@sdxc/mail/middleware";
import { previews } from "@sdxc/mail/previews";
import { rollingCookie } from "@sdxc/rolling-cookie-middleware";
import { cspPatch } from "@sdxc/security-headers/csp-patch";
import { securityHeaders } from "@sdxc/security-headers/middleware";
import { remixCsp } from "@sdxc/security-headers/remix";
import { trace } from "@sdxc/trace-context/middleware";
import workersCache from "@sdxc/workers-cache/middleware";
import { cache as platformCache } from "cloudflare:workers";
import { asyncContext } from "remix/middleware/async-context";
import { cop } from "remix/middleware/cop";
import { csp, getCspNonce } from "remix/middleware/csp";
import { formData } from "remix/middleware/form-data";
import { methodOverride } from "remix/middleware/method-override";
import { render } from "remix/middleware/render";
import { createRouter } from "remix/router";

import type Limiters from "~/app/services/rate-limiters";

import { MAIL_FROM, MAIL_REPLY_TO } from "~/app/emails/sender";
import defaultHandler from "~/app/http/controllers/default-handler";
import { audit } from "~/app/http/middleware/audit";
import i18n from "~/app/http/middleware/i18n";
import limitedPage from "~/app/http/middleware/limited-page";
import { mediaSafety } from "~/app/http/middleware/media-safety";
import { isPictureForm, pictureForms } from "~/app/http/middleware/picture-forms";
import { rateLimiters } from "~/app/http/middleware/rate-limiters";
import { createSessionMiddleware } from "~/app/http/middleware/session";
import { createVisitCookie, visit } from "~/app/http/middleware/visit";
import { assetResolver } from "~/app/initializers/assets";
import { polar } from "~/app/initializers/billing";
import { openDatabase } from "~/app/initializers/database";
import { SUPPORTED_LANGUAGES } from "~/app/initializers/i18n";
import { logger } from "~/app/initializers/logger";
import { mail } from "~/app/initializers/mail";
import { queueEmail, transport } from "~/app/initializers/mail-transport";
import { openMediaSafety } from "~/app/initializers/media-safety";
import { createRateLimiters } from "~/app/initializers/rate-limiters";
import registry from "~/app/models";
import { CONTENT_SECURITY_POLICY, SECURITY_POLICY } from "~/config/security-policy";
import routes from "~/routes/web";

/**
 * Paths exempt from cross-origin protection: each is authenticated by its own credential — a
 * client secret or signed token — so misconfiguring this list breaks every relying party's
 * login at once, except the CSP report endpoint, which only logs what browsers send it.
 */
const COP_BYPASS_PATTERNS = ["/oauth/{path...}", "/api/{path...}", "/oidc/logout", "/reports/csp"];

/** Room for the longest form or token request here, and for a billing notice. */
const MAX_BODY_BYTES = 1024 * 1024;

/** The context a controller sees once the router's middleware has run. */
export type AppContext = RouterContext<ReturnType<typeof createWebRouter>>;

declare module "@remix-run/fetch-router" {
	/** Types `createAction` and `createController` with the context the router's chain builds. */
	interface RouterTypes {
		context: AppContext;
	}
}

/** What the router reads per request, and the services a test substitutes for the bindings. */
export interface WebRouterOptions {
	/** KV namespace backing session storage. */
	kv: KVNamespace;
	/** Secret the session and visit cookies are signed with. */
	cookieSecret: string;
	/** Whether both cookies should be marked `Secure`. */
	secure: boolean;
	/** Billing platform published on every request; defaults to the configured Polar organization. */
	billing?: Billing;
	/** Database published on every request; defaults to this worker's own D1 connection. */
	db?: DataTable;
	/** Limiters every protected endpoint spends from; defaults to this worker's own bindings. */
	limiters?: Limiters;
	/** What pictures are checked with; defaults to this worker's own, off until it has credentials. */
	mediaSafety?: MediaSafety;
	/** How mail leaves the worker; defaults to this worker's own transport. */
	mailTransport?: Transport;
	/** Where `ctx.email.queue()` hands a delivery; defaults to this worker's `email` job. */
	mailQueue?: (delivery: QueuedEmail) => Promise<void>;
}

/**
 * Builds the app's fetch-router: global middleware, then every route mapped to its
 * controller. Middleware order matters: normalizing `HEAD` to `GET` runs first so every
 * downstream check treats it like the request it probes.
 */
export function createWebRouter(options: WebRouterOptions) {
	let visitCookie = createVisitCookie(options.cookieSecret, options.secure);

	let router = createRouter({
		middleware: [
			headRequests(),
			asyncContext(),
			database(options.db ?? openDatabase()),
			models(registry, (ctx) => ({ db: ctx.db })),
			rateLimiters(() => options.limiters ?? createRateLimiters()),
			mediaSafety(() => options.mediaSafety ?? openMediaSafety()),
			log(logger),
			/** Every request starts its own trace, so no caller chooses what it is logged under. */
			trace({ accept: () => false }),
			/** Marks every answer that states no lifetime of its own as one nobody may keep. */
			workersCache({ cache: () => platformCache }),
			getClientIP(),
			rollingCookie(visitCookie),
			visit(visitCookie),
			audit(),
			/** `pictureForms()` keeps its own limit, which answers with the form instead of a refusal. */
			bodyLimit({
				maxBytes: (ctx) => (isPictureForm(ctx) ? Number.POSITIVE_INFINITY : MAX_BODY_BYTES),
			}),
			pictureForms(),
			formData(),
			methodOverride(),
			createSessionMiddleware(options.kv, options.cookieSecret, options.secure),
			i18n,
			billing({ provider: options.billing ?? polar }),
			previews(mail, {
				locales: SUPPORTED_LANGUAGES,
				enabled: import.meta.env.DEV,
				stylesheets: () => assetResolver.getStylesheets("resources/layouts/document.tsx"),
			}),
			mailer({
				transport: options.mailTransport ?? transport,
				from: MAIL_FROM,
				replyTo: MAIL_REPLY_TO,
				mail,
				queue: options.mailQueue ?? queueEmail,
			}),
			cop({ insecureBypassPatterns: COP_BYPASS_PATTERNS }),
			/**
			 * Right before the assets and the renderer: Remix owns CSP and the nonce;
			 * this package owns HSTS, Referrer-Policy and the rest. `cspPatch` wraps both so
			 * a single page can widen the policy after it is written.
			 */
			cspPatch(),
			csp({
				policy: ({ nonce }) => remixCsp(CONTENT_SECURITY_POLICY, nonce),
				reportingEndpoints: { csp: "/reports/csp" },
			}),
			securityHeaders(SECURITY_POLICY),
			assets(assetResolver, {
				stylesheets: "resources/layouts/document.tsx",
				script: "bootstrap/browser.ts",
				nonce: (ctx) => getCspNonce(ctx),
			}),
			render({ assets: assetResolver }),
			limitedPage(),
		],
		defaultHandler,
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
		routes.legal.privacy,
		lazy(() => import("~/app/http/controllers/legal/privacy")),
	);
	router.map(
		routes.legal.terms,
		lazy(() => import("~/app/http/controllers/legal/terms")),
	);
	router.map(
		routes.userinfo,
		lazy(() => import("~/app/http/controllers/userinfo")),
	);
	router.map(
		routes.authorize,
		lazy(() => import("~/app/http/controllers/authorize")),
	);
	router.map(
		routes.emailCode.request,
		lazy(() => import("~/app/http/controllers/email-code/request")),
	);
	router.map(
		routes.emailCode.verify,
		lazy(() => import("~/app/http/controllers/email-code/verify")),
	);
	router.map(
		routes.emailCode.cancel,
		lazy(() => import("~/app/http/controllers/email-code/cancel")),
	);
	router.map(
		routes.passkeySignIn,
		lazy(() => import("~/app/http/controllers/passkey-sign-in")),
	);
	router.map(
		routes.passwordSignIn,
		lazy(() => import("~/app/http/controllers/password-sign-in")),
	);
	router.map(
		routes.passwordOffer,
		lazy(() => import("~/app/http/controllers/password-offer")),
	);
	router.map(
		routes.passwordConfirm,
		lazy(() => import("~/app/http/controllers/password-confirm")),
	);
	router.map(
		routes.continueTo,
		lazy(() => import("~/app/http/controllers/continue-to")),
	);
	router.map(
		routes.agentAnswer,
		lazy(() => import("~/app/http/controllers/agent-answer")),
	);
	router.map(
		routes.connectConfirm,
		lazy(() => import("~/app/http/controllers/connect-confirm")),
	);
	router.map(
		routes.twoStep,
		lazy(() => import("~/app/http/controllers/two-step/verify")),
	);
	router.map(
		routes.twoStepSetup,
		lazy(() => import("~/app/http/controllers/two-step/setup")),
	);
	router.map(
		routes.twoStepCodes,
		lazy(() => import("~/app/http/controllers/two-step/recovery-codes")),
	);
	router.map(
		routes.twoStepReset,
		lazy(() => import("~/app/http/controllers/two-step/reset")),
	);
	router.map(
		routes.twoStepResetCancel,
		lazy(() => import("~/app/http/controllers/two-step/cancel-reset")),
	);
	router.map(
		routes.emailUndo,
		lazy(() => import("~/app/http/controllers/email-undo")),
	);
	router.map(
		routes.recover,
		lazy(() => import("~/app/http/controllers/recover")),
	);
	router.map(
		routes.recoverStop,
		lazy(() => import("~/app/http/controllers/recover-stop")),
	);
	router.map(
		routes.onboarding,
		lazy(() => import("~/app/http/controllers/onboarding")),
	);
	router.map(
		routes.keepAccount,
		lazy(() => import("~/app/http/controllers/keep-account")),
	);
	router.map(
		routes.usernameAvailability,
		lazy(() => import("~/app/http/controllers/username-availability")),
	);
	router.map(
		routes.userAvatar,
		lazy(() => import("~/app/http/controllers/user-avatar")),
	);
	router.map(
		routes.clientLogo,
		lazy(() => import("~/app/http/controllers/client-logo")),
	);
	router.map(
		routes.passkeyOffer,
		lazy(() => import("~/app/http/controllers/passkey-offer")),
	);
	router.map(
		routes.verifyEmail,
		lazy(() => import("~/app/http/controllers/verify-email")),
	);
	router.map(
		routes.password.forgot,
		lazy(() => import("~/app/http/controllers/password/forgot")),
	);
	router.map(
		routes.password.reset,
		lazy(() => import("~/app/http/controllers/password/reset")),
	);
	router.map(
		routes.auth.provider,
		lazy(() => import("~/app/http/controllers/auth/provider")),
	);
	router.map(
		routes.auth.providerCallback,
		lazy(() => import("~/app/http/controllers/auth/provider-callback")),
	);
	router.map(
		routes.auth.callback,
		lazy(() => import("~/app/http/controllers/auth/callback")),
	);
	router.map(
		routes.oauth.token,
		lazy(() => import("~/app/http/controllers/oauth/token")),
	);
	router.map(
		routes.oauth.revoke,
		lazy(() => import("~/app/http/controllers/oauth/revoke")),
	);
	router.map(
		routes.oauth.introspect,
		lazy(() => import("~/app/http/controllers/oauth/introspect")),
	);
	router.map(
		routes.oidc.logout,
		lazy(() => import("~/app/http/controllers/oidc/logout")),
	);
	router.map(
		routes.portal,
		lazy(() => import("~/app/http/controllers/portal")),
	);
	router.map(
		routes.account.profile,
		lazy(() => import("~/app/http/controllers/account/profile")),
	);
	router.map(
		routes.account.picture,
		lazy(() => import("~/app/http/controllers/account/picture")),
	);
	router.map(
		routes.account.profileEdit,
		lazy(() => import("~/app/http/controllers/account/profile-edit")),
	);
	router.map(
		routes.account.backupEmail,
		lazy(() => import("~/app/http/controllers/account/backup-email")),
	);
	router.map(
		routes.account.email,
		lazy(() => import("~/app/http/controllers/account/email")),
	);
	router.map(
		routes.account.download,
		lazy(() => import("~/app/http/controllers/account/download")),
	);
	router.map(
		routes.account.delete,
		lazy(() => import("~/app/http/controllers/account/delete")),
	);
	router.map(
		routes.account.sessions,
		lazy(() => import("~/app/http/controllers/account/sessions")),
	);
	router.map(
		routes.account.grants,
		lazy(() => import("~/app/http/controllers/account/grants")),
	);
	router.map(
		routes.account.password,
		lazy(() => import("~/app/http/controllers/account/password")),
	);
	router.map(
		routes.account.connections,
		lazy(() => import("~/app/http/controllers/account/connections")),
	);
	router.map(
		routes.account.connectionFinish,
		lazy(() => import("~/app/http/controllers/account/connection-finish")),
	);
	router.map(
		routes.account.billing,
		lazy(() => import("~/app/http/controllers/account/billing")),
	);
	router.map(
		routes.account.passkeys,
		lazy(() => import("~/app/http/controllers/account/passkeys")),
	);
	router.map(
		routes.account.twoStep,
		lazy(() => import("~/app/http/controllers/account/two-step")),
	);
	router.map(
		routes.account.twoStepSetup,
		lazy(() => import("~/app/http/controllers/account/two-step-setup")),
	);
	router.map(
		routes.account.support,
		lazy(() => import("~/app/http/controllers/account/support")),
	);
	router.map(
		routes.account.verifyEmailResend,
		lazy(() => import("~/app/http/controllers/account/verify-email-resend")),
	);
	router.map(
		routes.wellKnown.openidConfiguration,
		lazy(() => import("~/app/http/controllers/well-known/openid-configuration")),
	);
	router.map(
		routes.wellKnown.oauthAuthorizationServer,
		lazy(() => import("~/app/http/controllers/well-known/oauth-authorization-server")),
	);
	router.map(
		routes.wellKnown.jwks,
		lazy(() => import("~/app/http/controllers/well-known/jwks")),
	);
	router.map(
		routes.wellKnown.changePassword,
		lazy(() => import("~/app/http/controllers/well-known/change-password")),
	);
	router.map(
		routes.wellKnown.passkeyEndpoints,
		lazy(() => import("~/app/http/controllers/well-known/passkey-endpoints")),
	);
	router.map(
		routes.admin.dashboard,
		lazy(() => import("~/app/http/controllers/admin/dashboard")),
	);
	router.map(
		routes.admin.clients,
		lazy(() => import("~/app/http/controllers/admin/clients")),
	);
	router.map(
		routes.admin.clientNew,
		lazy(() => import("~/app/http/controllers/admin/client-new")),
	);
	router.map(
		routes.admin.client,
		lazy(() => import("~/app/http/controllers/admin/client")),
	);
	router.map(
		routes.admin.clientEdit,
		lazy(() => import("~/app/http/controllers/admin/client-edit")),
	);
	router.map(
		routes.admin.audit,
		lazy(() => import("~/app/http/controllers/admin/audit")),
	);
	router.map(
		routes.admin.auditVisit,
		lazy(() => import("~/app/http/controllers/admin/audit-visit")),
	);
	router.map(
		routes.admin.clientAudit,
		lazy(() => import("~/app/http/controllers/admin/client-audit")),
	);
	router.map(
		routes.admin.subjectAudit,
		lazy(() => import("~/app/http/controllers/admin/subject-audit")),
	);
	router.map(
		routes.admin.subjects,
		lazy(() => import("~/app/http/controllers/admin/subjects")),
	);
	router.map(
		routes.admin.subject,
		lazy(() => import("~/app/http/controllers/admin/subject")),
	);
	router.map(
		routes.admin.subjectEdit,
		lazy(() => import("~/app/http/controllers/admin/subject-edit")),
	);
	router.map(
		routes.admin.subjectSupport,
		lazy(() => import("~/app/http/controllers/admin/subject-support")),
	);
	router.map(
		routes.admin.supportVisit,
		lazy(() => import("~/app/http/controllers/admin/support-visit")),
	);
	router.map(
		routes.api.subject,
		lazy(() => import("~/app/http/controllers/api/subject")),
	);
	router.map(
		routes.cspReports,
		lazy(() => import("~/app/http/controllers/csp-reports")),
	);

	return router;
}
