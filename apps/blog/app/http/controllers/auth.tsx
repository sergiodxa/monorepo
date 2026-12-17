/**
 * Authentication controllers for the blog: the guest-only login page, the logout
 * confirmation and sign-out, and the OIDC callback that finishes the authorization-code
 * flow, reconciles the provider's profile with the local account, and opens the session.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { AuthError, AuthErrorCode } from "@sdxc/auth/auth-error";
import { contextOf } from "@sdxc/auth/remix/context";
import { redirect } from "@sdxc/http/response";
import { isFailure, wrap } from "@sdxc/result";
import { createAction, createController, type Middleware } from "remix/router";

import { isAuthenticated, login, logout, passedSecondStep } from "~/app/http/middleware/auth";
import { SECOND_STEP_ACR } from "~/app/http/middleware/require-second-step";
import { parseReturnPath, requestedReturnPath } from "~/app/http/return-path";
import { relyingParty } from "~/app/initializers/relying-party";
import { UnverifiedEmailError } from "~/app/models/users";
import { isDevLoginEnabled } from "~/app/services/dev-login";
import { LoginView } from "~/resources/views/auth/login";
import { LogoutView } from "~/resources/views/auth/logout";
import { SecondStepView } from "~/resources/views/auth/second-step";
import routes from "~/routes/web";

/** What the login screen says about a login that could not be completed. */
const GENERIC_FAILURE = "Authentication failed. Please try again.";

/** What the login screen says when an unverified email names an existing account. */
const UNVERIFIED_EMAIL_FAILURE =
	"This email belongs to an existing account. Verify it with the identity provider, then sign in again.";

/**
 * What the login screen says about each way the provider's answer can be refused, so a
 * visitor reads which step failed instead of one message for every cause.
 */
const FAILURE_MESSAGES: Partial<Record<AuthErrorCode, string>> = {
	[AuthErrorCode.MissingTransaction]: "Authentication failed. Missing transaction.",
	[AuthErrorCode.StateMismatch]: "Authentication failed. Invalid state.",
	[AuthErrorCode.AcrNotSatisfied]: "The CMS needs a second step. Please try again.",
	[AuthErrorCode.MissingCode]: "Authentication failed. Missing callback params.",
	[AuthErrorCode.MissingIdToken]: "Authentication failed. Missing token response.",
};

/**
 * Tells the browser to drop every other copy of this origin's state, so a shared
 * machine keeps nothing readable behind after a sign-out.
 */
const LOGOUT_HEADERS = { "Clear-Site-Data": '"*"' };

/**
 * Turns a refused login into the sentence the login screen shows. A refusal the
 * provider explained is reported in its own words, since it names the reason the
 * account could not be used.
 *
 * @param error What the callback threw.
 * @returns The message rendered with the login form.
 */
function describeFailure(error: Error): string {
	if (error instanceof UnverifiedEmailError) return UNVERIFIED_EMAIL_FAILURE;
	if (!(error instanceof AuthError)) return GENERIC_FAILURE;

	if (error.code === AuthErrorCode.AuthorizationFailed) {
		return error.providerErrorDescription ?? error.providerError ?? GENERIC_FAILURE;
	}

	return FAILURE_MESSAGES[error.code] ?? GENERIC_FAILURE;
}

/**
 * Sends a visitor who already has a session where the login URL's `next` points, or to the
 * dashboard, since the login they came for is already done.
 */
let guestOnlyMiddleware: Middleware[] = [
	async (ctx, next) => {
		if (isAuthenticated()) {
			let destination = (await requestedReturnPath(ctx.url)) ?? routes.cms.dashboard.href();
			return redirect(destination, { status: redirect.Status.SeeOther });
		}

		return next();
	},
];

/** Login route controller for rendering and starting the OAuth flow. */
export let loginController = createController(routes.auth.login, {
	middleware: guestOnlyMiddleware,
	actions: {
		/**
		 * Renders the login screen where visitors start external authentication, its form
		 * carrying the page the screen's `next` names, so a visitor holds no session until
		 * they actually sign in.
		 */
		async index(ctx) {
			return ctx.render(LoginView, {
				next: await requestedReturnPath(ctx.url),
				devLogin: isDevLoginEnabled(ctx.url),
			});
		},

		/**
		 * Starts an authorization transaction returning to the action URL's `next`. The
		 * provider round trip carries it in the transaction; without one, the login lands on
		 * the dashboard.
		 * @returns Redirect to the provider authorization endpoint.
		 */
		async action(ctx) {
			let returnTo = await requestedReturnPath(ctx.url);
			return relyingParty(ctx.url).authorize(contextOf(ctx), { returnTo });
		},
	},
});

/** Asks an editor for the second step the CMS requires, keeping the page they were opening. */
export let secondStepController = createController(routes.auth.secondStep, {
	actions: {
		/**
		 * Explains what is asked before leaving the site. Nobody signed in is sent to the login
		 * screen, and someone who passed the step already goes on to their page.
		 */
		async index(ctx) {
			let next = await requestedReturnPath(ctx.url);
			if (!isAuthenticated()) {
				return redirect(routes.auth.login.index.href(null, { searchParams: { next } }), {
					status: redirect.Status.SeeOther,
				});
			}
			if (passedSecondStep()) {
				return redirect(next ?? routes.cms.dashboard.href(), {
					status: redirect.Status.SeeOther,
				});
			}
			return ctx.render(SecondStepView, { next });
		},

		/**
		 * Starts an authorization the callback accepts only with a second step.
		 * @returns Redirect to the provider authorization endpoint.
		 */
		async action(ctx) {
			return relyingParty(ctx.url).authorize(contextOf(ctx), {
				returnTo: await requestedReturnPath(ctx.url),
				acrValues: SECOND_STEP_ACR,
			});
		},
	},
});

/**
 * Answers a sign-out that ends here, sending the reader to the feed with the client
 * state cleared, which is where a person who is already signed out belongs.
 *
 * @returns 303 redirect to the feed.
 */
function signedOut(): Response {
	return redirect(routes.feed.href(), {
		status: redirect.Status.SeeOther,
		headers: LOGOUT_HEADERS,
	});
}

/** Logout route controller for confirmation and local session teardown. */
export let logoutController = createController(routes.auth.logout, {
	actions: {
		/**
		 * Renders the logout confirmation screen shown before session teardown. A reader
		 * carrying no session reads the feed instead: there is nothing to confirm, and a
		 * login prompt would answer the opposite of what they asked for.
		 * @returns The confirmation page, or a 303 redirect to the feed.
		 */
		async index(ctx) {
			if (!isAuthenticated()) {
				return redirect(routes.feed.href(), { status: redirect.Status.SeeOther });
			}

			return ctx.render(LogoutView, {});
		},

		/**
		 * Ends the session on both sides: the provider is handed the `id_token_hint` that
		 * names its own session, and this app's session is destroyed whatever the provider
		 * answers, so a handoff that cannot be built still signs the person out here.
		 *
		 * @returns 303 redirect to the provider logout endpoint, or to the feed.
		 */
		async action(ctx) {
			if (!isAuthenticated()) {
				logout();
				return signedOut();
			}

			let ended = await wrap(() =>
				relyingParty(ctx.url).endSession(contextOf(ctx), {
					returnTo: routes.feed.href(),
					redirect: false,
				}),
			);

			logout();

			if (isFailure(ended)) return signedOut();

			return redirect(ended.data, {
				status: redirect.Status.SeeOther,
				headers: LOGOUT_HEADERS,
			});
		},
	},
});

/** OAuth callback action that completes login and establishes the local session. */
export let callbackAction = createAction(routes.auth.callback, {
	middleware: [],
	/**
	 * Correlates the provider's answer with the login that asked for it and verifies the ID
	 * token before any claim is believed, then reconciles the subject with a local account;
	 * a refused reconcile ends the session the callback opened, leaving the visitor anonymous.
	 *
	 * @returns The login view carrying an error, or a 303 redirect to the page the login was started for, the dashboard when it named none.
	 */
	handler: async (ctx) => {
		let client = relyingParty(ctx.url);
		let result = await wrap(() => client.callback(contextOf(ctx)));

		if (isFailure(result)) {
			ctx.log.warn("auth.callback_failed", {
				code: result.error instanceof AuthError ? result.error.code : null,
				provider_error: result.error instanceof AuthError ? result.error.providerError : null,
			});

			return ctx.render(LoginView, { error: describeFailure(result.error) });
		}

		let grant = result.data;
		let user = await ctx.models.users.findOrCreateFromAuthProfile({
			subjectId: grant.subject,
			...grant.profile,
		});

		if (isFailure(user)) {
			logout();
			ctx.log.warn("auth.account_link_refused", { reason: user.error.name });
			return ctx.render(LoginView, { error: describeFailure(user.error) });
		}

		login(user.data, { secondStep: client.mfa(grant.idToken) });
		ctx.log
			.set({ user: { id: user.data.id, username: user.data.username } })
			.note("auth.callback_completed");

		let returnTo = parseReturnPath(grant.returnTo) ?? routes.cms.dashboard.href();
		return redirect(returnTo, { status: redirect.Status.SeeOther });
	},
});
