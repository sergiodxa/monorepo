/**
 * Session-based authentication: the session carries the signed-in account's id
 * alongside the tokens the login stored, and the account is read from the user
 * repository on every request so handlers always see a live user record.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthState } from "remix/middleware/auth";
import type { Middleware, RequestContext } from "remix/router";

import { sessionScheme } from "@sdxc/auth/remix/schemes";
import { getContext } from "remix/middleware/async-context";
import { auth as createAuthMiddleware, Auth } from "remix/middleware/auth";
import { createContextKey } from "remix/router";
import { Session } from "remix/session";

import type * as schema from "~/database/schema";

import { relyingParty } from "~/app/initializers/relying-party";

/**
 * Session key used to store the authenticated user id.
 */
export let AUTH_SESSION_USER_ID_KEY = "userId";

/** Session key holding whether the sign-in behind it took a second step. */
const SECOND_STEP_KEY = "secondStep";

let authUserKey = createContextKey<schema.SelectUser | null>();

/**
 * Auth middleware that resolves the signed-in account from the session, renewing the
 * stored tokens when they lapse. Built per request because the client credentials and
 * the cache it reads the provider's keys through come from request-scoped bindings.
 */
export let auth: Middleware<{
	key: typeof Auth;
	value: AuthState<schema.SelectUser>;
	property: "auth";
}> = (ctx, next) => {
	let middleware = createAuthMiddleware({
		schemes: [sessionScheme(relyingParty(ctx.url), { verify: () => readSessionUser(ctx.models) })],
	});

	return middleware(ctx, next);
};

export default auth;

/**
 * Resolves the authenticated user once per request and caches it in context so
 * repeated calls reuse the same record. Requires the auth middleware to have
 * run for the request.
 */
export function getAuthUser() {
	let ctx = getContext();

	if (ctx.has(authUserKey)) {
		let user = ctx.get(authUserKey);
		return user ?? null;
	}

	if (!ctx.has(Auth)) {
		throw new Error("Auth not found in context. Make sure to use the auth middleware.");
	}

	let user = resolveCurrentUser();
	ctx.set(authUserKey, user);
	return user;
}

/**
 * Indicates whether the current request has an authenticated user.
 */
export function isAuthenticated() {
	return Boolean(getAuthUser());
}

/**
 * Signs the user in under a freshly generated session id, so the signed-in
 * session is distinct from the one held while anonymous.
 *
 * @param user The account signing in.
 * @param options.secondStep Whether the provider vouched for a second step, which the CMS needs.
 */
export function login(user: schema.SelectUser, options: { secondStep: boolean }) {
	let session = readSession();
	session.regenerateId();
	session.set(AUTH_SESSION_USER_ID_KEY, user.id);
	session.set(SECOND_STEP_KEY, options.secondStep);
	getContext().set(authUserKey, user);
}

/** Whether the current session's sign-in took a second step; one from before it was recorded did not. */
export function passedSecondStep(): boolean {
	return readSession().get(SECOND_STEP_KEY) === true;
}

/**
 * Destroys the current session and clears cached auth user context.
 */
export function logout() {
	let session = readSession();
	session.destroy();
	getContext().set(authUserKey, null);
}

/**
 * Reads the account the login recorded, so a handler sees the row as it stands now
 * rather than a copy captured when the person signed in.
 *
 * @param models The request's models, taken from the context the middleware runs in.
 */
function readSessionUser(models: RequestContext["models"]) {
	let userId = readSession().get(AUTH_SESSION_USER_ID_KEY);
	if (typeof userId !== "string") return null;
	return models.users.find(userId);
}

function readSession() {
	let ctx = getContext();
	if (!ctx.has(Session)) {
		throw new Error("Session not found in context. Make sure to use the session middleware.");
	}

	let session = ctx.get(Session);
	if (!session)
		throw new Error("Session not found in context. Make sure to use the session middleware.");
	return session;
}

function resolveCurrentUser() {
	let auth = getContext().get(Auth) as { ok: boolean; identity: schema.SelectUser };
	if (!auth.ok) return null;
	return auth.identity;
}
