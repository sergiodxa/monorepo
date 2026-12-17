/**
 * The OIDC ID token this server issues: a JWT with typed accessors for the standard
 * identity claims, plus the generator that builds one for a subject and a client.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toUnixSeconds } from "@sdxc/dates";
import { toSeconds } from "@sdxc/duration";
import { JWT } from "@sdxc/jwt";
import { generateUUID } from "@sdxc/uuid/v4";

import type { Delegation } from "~/app/services/tokens/delegation";

import { delegationClaims } from "~/app/services/tokens/delegation";
import { ID_TOKEN_TTL, ISSUER } from "~/config/oidc";

/** An ID token, read from or minted for a relying party. */
export default class IdToken extends JWT {
	/** The person the token identifies (`sub`). */
	override get subject() {
		return this.parser.string("sub");
	}

	/** The relying party the token was issued to (`aud`). */
	override get audience() {
		return this.parser.string("aud");
	}

	/** Display name, present only when the `profile` scope was granted. */
	get name() {
		return this.parser.string("name");
	}

	/** Email address, present only when the `email` scope was granted. */
	get email() {
		return this.parser.string("email");
	}

	/** Avatar URL, present only when the `profile` scope was granted. */
	get picture() {
		return this.parser.string("picture");
	}

	/** Username, present only when the `profile` scope was granted. */
	get username() {
		return this.parser.string("preferred_username");
	}

	/** Whether the address in {@link email} has been verified. */
	get emailVerified() {
		return this.parser.boolean("email_verified");
	}

	/** The value echoed back from the authorization request, binding it to this token. */
	get nonce() {
		return this.parser.string("nonce");
	}

	/** When the person last authenticated, in seconds since the epoch. */
	get authTime() {
		return this.parser.number("auth_time");
	}

	/** The authentication context the sign-in met, or `null` when it proved one step. */
	get authenticationContext() {
		return this.parser.has("acr") ? this.parser.string("acr") : null;
	}

	/** The visit the token belongs to (`sid`), or `null` when the person signed in themselves. */
	get visitId(): string | null {
		return this.parser.has("act") ? this.parser.string("sid") : null;
	}

	/**
	 * Mints an ID token valid for {@link ID_TOKEN_TTL}, timestamped in the seconds
	 * RFC 7519 NumericDate defines. The granted scope decides which optional claims
	 * are written, so a relying party sees only what the person consented to share.
	 *
	 * @param subject - The person being identified.
	 * @param client - The relying party the token is addressed to.
	 * @param options - Nonce to echo, granted scopes, when and how the person signed in, and who is acting for them.
	 */
	static generate(
		subject: {
			id: string;
			email: string;
			avatar: string;
			username: string;
			displayName: string;
			emailVerified: boolean;
			locale: string | null;
			timezone: string | null;
		},
		client: { id: string },
		options?: {
			nonce?: string | null;
			scope?: string[];
			authTime?: number;
			acr?: string | null;
			amr?: string[];
			delegation?: Delegation | null;
		},
	) {
		let scope = options?.scope ?? ["openid"];
		let now = toUnixSeconds(Date.now());
		let delegation = options?.delegation;
		let lifetime = now + toSeconds(ID_TOKEN_TTL);
		let expiresAt = delegation ? Math.min(lifetime, delegation.endsAt) : lifetime;

		return new IdToken({
			sub: subject.id,
			iss: ISSUER,
			aud: client.id,
			jti: generateUUID(),
			exp: expiresAt,
			iat: now,
			...(options?.authTime && { auth_time: options.authTime }),
			...(options?.acr && { acr: options.acr }),
			...(options?.amr && options.amr.length > 0 && { amr: options.amr }),
			...(options?.nonce && { nonce: options.nonce }),
			...(delegation && delegationClaims(delegation)),
			...(scope.includes("email") && {
				email: subject.email,
				email_verified: subject.emailVerified,
			}),
			...(scope.includes("profile") && {
				name: subject.displayName,
				preferred_username: subject.username,
				picture: subject.avatar,
				...(subject.locale && { locale: subject.locale }),
				...(subject.timezone && { zoneinfo: subject.timezone }),
			}),
		});
	}
}
