/**
 * The security event token that tells an app a person's account is gone, signed like every other
 * token this server issues. It is the Shared Signals Framework's shape, so an app can check it
 * with any library that reads one.
 *
 * @see https://openid.net/specs/openid-risc-1_0-final.html
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toUnixSeconds } from "@sdxc/dates";
import { JWT } from "@sdxc/jwt";

import { ISSUER } from "~/config/oidc";

/** The event that says an account was permanently deleted. */
export const ACCOUNT_PURGED = "https://schemas.openid.net/secevent/risc/event-type/account-purged";

/** The media type a security event token travels as (RFC 8935). */
export const SECURITY_EVENT_TYPE = "application/secevent+jwt";

/** The part of a stored notice its token is built from. */
export interface PurgedAccount {
	id: string;
	created_at: number;
	client_id: string;
	subject_id: string;
}

/** A security event addressed to one app. */
export default class SecurityEventToken extends JWT {
	static override readonly type = "secevent+jwt";

	/**
	 * Says an account was deleted. The person is named in `sub_id` and the token never expires,
	 * so it cannot pass for an ID token; `jti` stays the same each time it is sent.
	 */
	static accountPurged(notice: PurgedAccount) {
		return new SecurityEventToken({
			iss: ISSUER,
			aud: notice.client_id,
			iat: toUnixSeconds(notice.created_at),
			jti: notice.id,
			sub_id: { format: "iss_sub", iss: ISSUER, sub: notice.subject_id },
			events: { [ACCOUNT_PURGED]: {} },
		});
	}
}
