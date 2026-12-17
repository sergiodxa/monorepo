/**
 * What a token says when someone acts for the person it names: an administrator visiting an
 * app as them, with their permission. `sub` stays the person, so the app finds their data, and
 * these claims say who is there, what they may do and which visit it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SupportAccess } from "~/app/models/support-requests";

/** Someone acting for a subject, for the length of one visit. */
export interface Delegation {
	/** The session the visit runs on, which a logout token names when it ends. */
	sessionId: string;
	actor: { id: string; name: string };
	access: SupportAccess;
	/** Seconds since the epoch; no token of the visit outlives it. */
	endsAt: number;
}

/** The claims of a delegated token: `act` as RFC 8693 §4.1 defines it, the limit, and the visit. */
export function delegationClaims({ sessionId, actor, access }: Delegation) {
	return { act: { sub: actor.id, name: actor.name }, support_access: access, sid: sessionId };
}
