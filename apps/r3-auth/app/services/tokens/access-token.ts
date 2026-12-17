/**
 * The OAuth 2.0 access token this server issues: a JWT with typed accessors for the
 * claims RFC 9068 defines, plus the generator that mints one for an audience, a
 * subject and a client.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fromUnixSeconds, toUnixSeconds } from "@sdxc/dates";
import { toSeconds } from "@sdxc/duration";
import { JWT } from "@sdxc/jwt";
import { generateUUID } from "@sdxc/uuid/v4";

import type { Delegation } from "~/app/services/tokens/delegation";

import { delegationClaims } from "~/app/services/tokens/delegation";
import { ACCESS_TOKEN_TTL, ISSUER } from "~/config/oidc";

/** An access token, read from or minted for the OAuth 2.0 endpoints. */
export default class AccessToken extends JWT {
	/** Unique token id (`jti`), which makes a token individually identifiable. */
	override get id() {
		return this.parser.string("jti");
	}

	/** Expiry as the raw `exp` claim, in seconds since the epoch. */
	override get expiresIn() {
		return this.parser.number("exp");
	}

	/** Narrowed to always present, so callers read the seconds without a null check. */
	override get expirationTime() {
		return this.parser.number("exp");
	}

	/** When the token was issued, converted from the seconds RFC 7519 stores. */
	override get issuedAt() {
		return fromUnixSeconds(this.parser.number("iat"));
	}

	/** The authorization server that signed the token (`iss`). */
	override get issuer() {
		return this.parser.string("iss");
	}

	/** The person the token speaks for (`sub`). */
	override get subject() {
		return this.parser.string("sub");
	}

	/**
	 * Granted scopes, empty when the token carries no `scope` claim: RFC 9068 writes
	 * `scope` only when scopes were granted, so a `client_credentials` or scope-less
	 * refresh token yields an empty list and the caller decides its entitlements.
	 */
	get scopes(): string[] {
		if (!this.parser.has("scope")) return [];
		return this.parser.string("scope").split(" ");
	}

	/**
	 * The client the token was issued to (`client_id`), which RFC 9068 §2.2 requires.
	 * Absent yields `null` rather than throwing, so a token minted before the claim
	 * existed stays readable for the rest of its lifetime.
	 */
	get clientId(): string | null {
		if (!this.parser.has("client_id")) return null;
		return this.parser.string("client_id");
	}

	/** The session the token ends with (`sid`), or `null` for one that lasts its own lifetime. */
	get sessionId(): string | null {
		return this.parser.has("sid") ? this.parser.string("sid") : null;
	}

	/**
	 * Mints an access token valid for {@link ACCESS_TOKEN_TTL}. Timestamps are seconds
	 * since the epoch, the NumericDate form RFC 7519 defines, and `scope` is written
	 * only when scopes were granted, as RFC 9068 requires.
	 *
	 * @param claims.audience - Client id, or the client plus every requested resource.
	 * @param claims.subjectId - The person the token speaks for, or the client itself for `client_credentials`, where RFC 9068 §2.2.1 has `sub` name the client.
	 * @param claims.clientId - The client that asked for the token.
	 * @param claims.scope - Granted scopes, joined into the space-separated claim.
	 * @param claims.delegation - Who is acting for the subject, when it is not the subject.
	 */
	static generate(claims: {
		audience: string | string[];
		subjectId: string;
		clientId: string;
		scope?: string[];
		delegation?: Delegation | null;
	}) {
		let now = toUnixSeconds(Date.now());
		let { delegation } = claims;
		let lifetime = now + toSeconds(ACCESS_TOKEN_TTL);
		let expiresAt = delegation ? Math.min(lifetime, delegation.endsAt) : lifetime;

		return new AccessToken({
			aud: claims.audience,
			client_id: claims.clientId,
			exp: expiresAt,
			iat: now,
			iss: ISSUER,
			jti: generateUUID(),
			sub: claims.subjectId,
			...(claims.scope && { scope: claims.scope.join(" ") }),
			...(delegation && delegationClaims(delegation)),
		});
	}

	/** Token lifetime in seconds, which is the unit `expires_in` is reported in. */
	static get ttl() {
		return toSeconds(ACCESS_TOKEN_TTL);
	}
}
