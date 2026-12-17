/**
 * A support visit as the app carries it on the viewer: who is visiting, what the person allowed,
 * and until when. It is read from the ID token the identity provider signs for the visit, whose
 * `act` claim is what tells a visit from the person signing in themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { IdToken } from "@sdxc/auth/id-token";
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";
import * as s from "remix/data-schema";
import { minLength } from "remix/data-schema/checks";

import type { Permission } from "~/app/policies/permissions";
import type { SelectSupportVisit } from "~/database/catalog-schema";

import { permissionsIn } from "~/app/policies/permissions";

/** How a support request's `login_hint` starts; any other hint names something else. */
const SUPPORT_HINT_PREFIX = "support:";

/** Milliseconds in a second, for a claim spelled in seconds since the epoch. */
const MS_PER_SECOND = 1000;

/** The claims a visit's ID token adds, every one of them needed to show and end the visit. */
const VISIT_CLAIMS = s.object({
	sub: s.string().pipe(minLength(1)),
	sid: s.string().pipe(minLength(1)),
	exp: s.number(),
	act: s.object({ sub: s.string().pipe(minLength(1)), name: s.string().pipe(minLength(1)) }),
	support_scope: s.string(),
});

/** Who is using the app as someone else, and within which limits. */
export interface VisitSession {
	/** The visit's `sid` at the identity provider. */
	id: string;
	/** The member of the support staff who is visiting. */
	actor: { id: string; name: string };
	/** What the person allowed; everything else is refused. */
	permissions: Permission[];
	endsAt: Date;
}

/** A visit's row as it is written when the visit starts. */
export type NewVisit = Omit<SelectSupportVisit, "created_at" | "updated_at">;

/** A visit's ID token that lacks a claim the visit cannot be shown or ended without. */
export class InvalidVisitError extends Error {
	override name = "InvalidVisitError";
}

/** Whether an ID token signs someone in as another person. */
export function isVisit(idToken: IdToken): boolean {
	return idToken.payload.act !== undefined;
}

/** Whether a `login_hint` names a support request. */
export function isSupportHint(hint: string): boolean {
	return hint.startsWith(SUPPORT_HINT_PREFIX) && hint.length > SUPPORT_HINT_PREFIX.length;
}

/**
 * The visit an ID token starts. A token that says someone acts for the person but leaves out
 * who, for how long or within which limits starts none.
 */
export function visitOf(idToken: IdToken): Result<NewVisit, InvalidVisitError> {
	let claims = s.parseSafe(VISIT_CLAIMS, idToken.payload);
	if (!claims.success) return failure(new InvalidVisitError("The visit's claims are incomplete"));

	let { sub, sid, exp, act, support_scope } = claims.value;
	return success({
		id: sid,
		subject_id: sub,
		actor_id: act.sub,
		actor_name: act.name,
		permissions: permissionsIn(support_scope.split(" ")).join(" "),
		ends_at: exp * MS_PER_SECOND,
	});
}

/** An open visit's row as the viewer carries it. */
export function toVisitSession(visit: NewVisit): VisitSession {
	return {
		id: visit.id,
		actor: { id: visit.actor_id, name: visit.actor_name },
		permissions: permissionsIn(visit.permissions.split(" ")),
		endsAt: new Date(visit.ends_at),
	};
}
