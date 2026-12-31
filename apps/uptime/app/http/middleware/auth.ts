/**
 * Auth middleware and the app-wide viewer accessor. The request's stored tokens are the
 * source of truth: the OIDC session scheme reads them, renews a lapsed access token, and
 * projects the ID token's claims into the {@link Viewer} that `getViewer()` answers with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthSession } from "@sdxc/auth/auth-session";
import type { Middleware } from "remix/router";

import { sessionScheme } from "@sdxc/auth/remix/schemes";
import { currentLog } from "@sdxc/logger";
import { getContext } from "remix/middleware/async-context";
import { auth as createAuthMiddleware } from "remix/middleware/auth";

import type { Viewer } from "~/app/services/viewer";

import { relyingParty } from "~/app/initializers/relying-party";
import { isVisit, toVisitSession } from "~/app/services/support/visit";
import { getViewer } from "~/app/services/viewer";

export type { Viewer } from "~/app/services/viewer";
export { getViewer } from "~/app/services/viewer";

/**
 * Projects the signed-in session's ID token into the viewer shape. A support visit signs in
 * only while its row says it is open, so one that ended answers `null`, as nobody signed in.
 *
 * @param auth - The token set the OIDC session scheme resolved.
 */
async function toViewer(auth: AuthSession): Promise<Viewer | null> {
	let idToken = auth.idToken;

	let viewer: Viewer = {
		id: idToken.subject,
		name: idToken.name ?? "",
		email: idToken.email ?? "",
		avatar: idToken.picture ?? "",
	};
	if (!isVisit(idToken)) return viewer;

	let visit = await getContext().models.supportVisits.findOpen(idToken.sessionId ?? "");
	if (visit?.subject_id !== viewer.id) return null;
	return { ...viewer, visit: toVisitSession(visit) };
}

/**
 * Resolves the viewer from the request's stored token set.
 *
 * Built per request because the scheme's relying party is, so the renewal it may
 * run presents the credentials for the origin the request arrived on.
 */
export let auth: Middleware = (ctx, next) => {
	return createAuthMiddleware({
		schemes: [sessionScheme(relyingParty(ctx.url), { verify: toViewer })],
	})(ctx, recordViewer);

	/**
	 * Puts `user.id` on the invocation's record here, the one place that knows who the
	 * request is for before any handler runs, so the whole record is attributed and the
	 * handlers under it record only what they alone know. A visit adds who is acting.
	 */
	function recordViewer() {
		let viewer = getViewer();
		if (viewer) currentLog()?.set({ user: { id: viewer.id } });
		if (viewer?.visit) {
			currentLog()?.set({ actor: { id: viewer.visit.actor.id, visit: viewer.visit.id } });
		}
		return next();
	}
};

export default auth;

/** True when the request carried a token set the auth middleware could resolve. */
export function isAuthenticated(): boolean {
	return getViewer() !== null;
}
