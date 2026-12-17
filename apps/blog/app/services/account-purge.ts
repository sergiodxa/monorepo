/**
 * The identity provider's notice that a person deleted their account there: a Security Event
 * Token (RFC 8417) carrying the RISC `account-purged` event. It is the whole authority for
 * deleting someone's data with nobody signed in, so anything unproven in it is refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Issuer } from "@sdxc/auth/issuer";
import type { Result } from "@sdxc/result";

import { AuthError, AuthErrorCode } from "@sdxc/auth/auth-error";
import { SecurityEventToken } from "@sdxc/jwt";
import { failure, isFailure, success, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";
import { minLength } from "remix/data-schema/checks";

/** The event that says the account no longer exists, and that its data should go too. */
const ACCOUNT_PURGED = "https://schemas.openid.net/secevent/risc/event-type/account-purged";

/** The person a notice names: a subject of one issuer (RFC 9493 §3.2.4). */
const SUBJECT_ID = s.object({
	format: s.literal("iss_sub"),
	iss: s.string(),
	sub: s.string().pipe(minLength(1)),
});

/** A notice that must delete nothing: forged, for another app, or naming nobody. */
export class InvalidPurgeError extends Error {
	override name = "InvalidPurgeError";
}

/**
 * The person a notice says is gone, `null` when it is a genuine notice of some other event.
 *
 * @param raw - The token as posted
 * @param issuer - The provider expected to have signed it
 * @param audience - This app's client id there
 * @throws When the notice cannot be checked yet, so the sender tries again
 */
export async function readAccountPurge(
	raw: string,
	issuer: Issuer,
	audience: string | undefined,
): Promise<Result<{ subjectId: string } | null, InvalidPurgeError>> {
	if (!audience) throw new Error("No client id to check the notice against");

	let [keys, identifier] = await Promise.all([issuer.keys(), issuer.identifier()]);

	let verified = await wrap(() =>
		SecurityEventToken.verify(raw, keys, { issuer: identifier, audience }),
	);
	if (isFailure(verified)) {
		if (AuthError.is(verified.error, AuthErrorCode.JwksFailed)) throw verified.error;
		return failure(
			new InvalidPurgeError("The notice failed verification", { cause: verified.error }),
		);
	}

	if (!Object.hasOwn(verified.data.events, ACCOUNT_PURGED)) return success(null);

	let subject = s.parseSafe(SUBJECT_ID, verified.data.payload.sub_id);
	if (!subject.success || subject.value.iss !== identifier) {
		return failure(new InvalidPurgeError("The notice names no subject of this issuer"));
	}
	return success({ subjectId: subject.value.sub });
}
