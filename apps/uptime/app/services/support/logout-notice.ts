/**
 * The identity provider's back-channel logout notice (OpenID Connect Back-Channel Logout 1.0): a
 * signed message saying one of its sessions ended. Each check here is one the specification
 * asks for before an app acts on a notice nobody is signed in to send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Issuer } from "@sdxc/auth/issuer";
import type { Result } from "@sdxc/result";

import { AuthError, AuthErrorCode } from "@sdxc/auth/auth-error";
import { JWT } from "@sdxc/jwt";
import { failure, isFailure, success, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";

/** The event every logout notice carries, which no other token of the provider does. */
const LOGOUT_EVENT = "http://schemas.openid.net/event/backchannel-logout";

/** What a notice must state beyond its signature, issuer and audience. */
const NOTICE_CLAIMS = s.object({
	events: s.object({ [LOGOUT_EVENT]: s.object({}) }),
	sid: s.optional(s.string()),
	nonce: s.optional(s.any()),
});

/** A notice that must change nothing: forged, expired, for another app, or of another kind. */
export class InvalidNoticeError extends Error {
	override name = "InvalidNoticeError";
}

/**
 * The session a notice says ended, `null` when it is about every session of a person.
 *
 * @param raw - The `logout_token` as posted
 * @param issuer - The provider expected to have signed it
 * @param audience - This app's client id there
 * @throws When the notice cannot be checked yet, so the sender tries again
 */
export async function readLogoutNotice(
	raw: string,
	issuer: Issuer,
	audience: string | undefined,
): Promise<Result<{ sessionId: string | null }, InvalidNoticeError>> {
	if (!audience) throw new Error("No client id to check the notice against");

	let [keys, identifier] = await Promise.all([issuer.keys(), issuer.identifier()]);

	let verified = await wrap(() =>
		JWT.verify(raw, keys, {
			issuer: identifier,
			audience,
			requiredClaims: ["iss", "aud", "iat", "exp", "jti"],
		}),
	);
	if (isFailure(verified)) {
		if (AuthError.is(verified.error, AuthErrorCode.JwksFailed)) throw verified.error;
		return failure(
			new InvalidNoticeError("The notice failed verification", { cause: verified.error }),
		);
	}

	let claims = s.parseSafe(NOTICE_CLAIMS, verified.data.payload);
	if (!claims.success || claims.value.nonce !== undefined) {
		return failure(new InvalidNoticeError("The token is no logout notice"));
	}
	return success({ sessionId: claims.value.sid ?? null });
}
