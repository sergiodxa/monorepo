/**
 * Who is signed in to this browser, read from the session row their sign-in opened. Any app's
 * sign-in counts, so the next app asks for nothing already proved, and revoking the row from
 * the account page, a password reset or a logout ends it here too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { SelectSession } from "~/database/schema";

import {
	getAccessToken,
	getRefreshToken,
	getSignedInSessionId,
	setSignedInSessionId,
	unsetSignedInSessionId,
	unsetTokens,
} from "~/app/http/middleware/session";
import { getSubjectFromAccessToken } from "~/app/services/access-token-claims";

/** A signed-in browser: its person, and how and when they proved who they are. */
export interface BrowserSession {
	subjectId: string;
	methods: string[];
	/** Epoch milliseconds; when the session opened, for one from before this was recorded. */
	authenticatedAt: number;
	secondFactorAt: number | null;
	/** Epoch milliseconds no session opened from this one outlives. */
	expiresAt: number;
}

/** The row when it is still inside its expiry, or `null`. */
function live(row: SelectSession | null): SelectSession | null {
	return row && row.expires_at > Date.now() ? row : null;
}

/**
 * The session this browser is signed in by, or `null`. The account area's own session counts
 * as well, which covers a browser signed in there alone; tokens whose session is gone are
 * dropped, so a revoked sign-in never starts another.
 */
export async function getBrowserSession(ctx: AppContext): Promise<BrowserSession | null> {
	let id = getSignedInSessionId();
	let row = id ? live(await ctx.models.sessions.find(id)) : null;
	if (id && !row) unsetSignedInSessionId();

	let refreshToken = getRefreshToken();
	if (!row && refreshToken) {
		row = live(await ctx.models.sessions.findByRefreshToken(refreshToken));
		if (!row) unsetTokens();
	}
	if (!row) return null;

	return {
		subjectId: row.subject_id,
		methods: row.auth_methods.split(" ").filter((method) => method.length > 0),
		authenticatedAt: row.authenticated_at ?? row.created_at,
		secondFactorAt: row.second_factor_at,
		expiresAt: row.expires_at,
	};
}

/**
 * Signs this browser in by the session just opened. Account-area tokens of someone else are
 * dropped, so the two never name different people.
 */
export function rememberBrowserSession(sessionId: string, subjectId: string): void {
	setSignedInSessionId(sessionId);
	let accessToken = getAccessToken();
	if (accessToken && getSubjectFromAccessToken(accessToken) !== subjectId) unsetTokens();
}
