/**
 * The OAuth 2.0 / OpenID Connect engine: the authorization-code, refresh-token and
 * client-credentials grants, revocation, introspection, userinfo, PKCE, the password login
 * flow, and back-/front-channel logout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Base64Url, password, randomToken, sha256, timingSafeEqual } from "@sdxc/crypto";
import { elapsed, subtract, toUnixSeconds } from "@sdxc/dates";
import { JWK, JWT } from "@sdxc/jwt";
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { SupportAccess } from "~/app/models/support-requests";
import type { Delegation } from "~/app/services/tokens/delegation";

import { SESSION_TTL } from "~/app/models/sessions";
import AccessToken from "~/app/services/tokens/access-token";
import IdToken from "~/app/services/tokens/id-token";
import LogoutToken from "~/app/services/tokens/logout-token";
import { MFA_CONTEXT } from "~/config/oidc";

/**
 * Clock tolerance for an `id_token_hint`. RP-Initiated Logout 1.0 treats the hint as a
 * pointer to the ending session, so a sign-out long after the token aged out still
 * works; signature, issuer and algorithm are what keep the hint trustworthy.
 */
const ID_TOKEN_HINT_CLOCK_TOLERANCE = Number.MAX_SAFE_INTEGER;

/**
 * Base class for every protocol failure, carrying the RFC 6749 error code and the
 * human-readable description an endpoint puts into its error envelope. Callers reach it
 * through `OIDC.Error`, so they match on the same objects the engine throws.
 */
class OAuth2Error extends globalThis.Error {
	override readonly name: string = "OAuth2Error";

	/**
	 * @param code - The `error` value to report, per RFC 6749.
	 * @param description - The `error_description` value to report.
	 */
	constructor(
		readonly code: string,
		readonly description: string,
	) {
		super(`OAuth2 error: ${code}`);
	}
}

/** The client could not be identified or its credentials did not check out. */
class InvalidClientError extends OAuth2Error {
	override readonly name = "InvalidClientError";

	constructor(override readonly description: string) {
		super("invalid_client", description);
	}
}

/** The grant (code, refresh token, session) is expired, unknown, or does not match the request. */
class InvalidGrantError extends OAuth2Error {
	override readonly name = "InvalidGrantError";

	constructor(override readonly description: string) {
		super("invalid_grant", description);
	}
}

/** The request is missing a required parameter or contradicts itself. */
class InvalidRequestError extends OAuth2Error {
	override readonly name = "InvalidRequestError";

	constructor(override readonly description: string) {
		super("invalid_request", description);
	}
}

/** A requested scope is unknown or outside what this client may request. */
class InvalidScopeError extends OAuth2Error {
	override readonly name = "InvalidScopeError";

	constructor(override readonly description: string) {
		super("invalid_scope", description);
	}
}

/** The client is known, and this operation is outside what it may do. */
class UnauthorizedClientError extends OAuth2Error {
	override readonly name = "UnauthorizedClientError";

	constructor(override readonly description: string = "Unauthorized client") {
		super("unauthorized_client", description);
	}
}

/** A `grant_type` outside the set this server implements. */
class UnsupportedGrantTypeError extends OAuth2Error {
	override readonly name = "UnsupportedGrantTypeError";

	constructor(override readonly description: string) {
		super("unsupported_grant_type", description);
	}
}

/** A `response_type` outside the set this server implements. */
class UnsupportedResponseTypeError extends OAuth2Error {
	override readonly name = "UnsupportedResponseTypeError";

	constructor(override readonly description: string) {
		super("unsupported_response_type", description);
	}
}

/** The person could not be authenticated, most often a wrong email or password. */
class AccessDeniedError extends OAuth2Error {
	override readonly name = "AccessDeniedError";

	constructor(override readonly description: string) {
		super("access_denied", description);
	}
}

/** The engine itself failed while handling a well-formed request. */
class InternalServerError extends OAuth2Error {
	override readonly name = "InternalServerError";

	constructor(override readonly description: string = "Internal server error") {
		super("internal_server_error", description);
	}
}

/**
 * The bearer access token presented at a protected endpoint is unusable — here, one that
 * was not issued with a scope the endpoint requires. Carries the `invalid_token` code
 * RFC 6750 §3.1 defines for the `WWW-Authenticate` challenge a bearer endpoint answers with.
 */
class InvalidTokenError extends OAuth2Error {
	override readonly name = "InvalidTokenError";

	constructor(override readonly description: string) {
		super("invalid_token", description);
	}
}

/** Absence is a legitimate answer from storage, so every boundary states it in the type. */
type Nullable<T> = T | null;

/**
 * What one back-channel logout delivery achieved. A relying party that answered and
 * refused the token stays apart from one that could not be reached, since a rejecting
 * deployment and a network fault call for different investigations.
 */
type BackchannelDelivery = { clientId: string; host: string | null } & (
	| { outcome: "delivered" }
	| { outcome: "refused"; status: number }
	| { outcome: "unreachable"; error: string }
);

/** Data shapes the engine exchanges with its storage layer and its callers. */
export namespace OIDC {
	/**
	 * Where the engine reports a failure it recovers from on its own, so a recovery
	 * that keeps failing stays visible while the request it happened on succeeds. The
	 * invocation's log satisfies it; a test hands in a recording double.
	 */
	export interface Log {
		/**
		 * @param name - Stable dotted event name, matched on when reading a record.
		 * @param fields - Flat scalar detail about the failure; carries no credential material.
		 */
		warn(
			name: string,
			fields?: Record<string, string | number | boolean | null | undefined>,
		): unknown;
	}

	/** A person who can sign in, reduced to the identity claims the engine needs. */
	export interface Subject {
		id: string;
		avatar: string;
		username: string;
		displayName: string;
		emailAddress: string;
		emailVerifiedAt: Date | null;
		/** The language they prefer, or `null` when they never said. */
		locale: string | null;
		/** The time zone they keep, or `null` when they never said. */
		timezone: string | null;
	}

	/** A subject's password credential. `verifiedAt` being `null` blocks sign-in outright. */
	export interface Credential {
		subjectId: string;
		passwordHash: string;
		verifiedAt: Date | null;
	}

	/** One of the secrets a client authenticates with. `lastUsedAt` is `null` before its first use. */
	export interface ClientSecret {
		id: string;
		secret: string;
		lastUsedAt: Date | null;
	}

	/** A recorded consent: this subject authorized this client. */
	export interface Grant {
		id: string;
		subjectId: string;
		clientId: string;
	}

	/**
	 * A session joined to its client's logout configuration, which is what the logout
	 * fan-out needs to decide whom to notify and whether to name the session.
	 */
	export interface SessionWithClient {
		sessionId: string;
		clientId: string;
		backchannelLogoutUri: string | null;
		backchannelLogoutSessionRequired: string | null;
		frontchannelLogoutUri: string | null;
		frontchannelLogoutSessionRequired: string | null;
		/** Whether it is a visit by someone else, which ends on its own and leaves the person signed in. */
		visit?: boolean;
	}

	/**
	 * A session whose client registered a back-channel logout endpoint, which is what
	 * makes it a recipient of a logout token.
	 */
	export interface BackchannelRecipient extends Omit<SessionWithClient, "backchannelLogoutUri"> {
		backchannelLogoutUri: string;
	}

	/**
	 * A session whose client registered a front-channel logout endpoint, which is what
	 * earns it an iframe in the logout page.
	 */
	export interface FrontchannelRecipient extends Omit<SessionWithClient, "frontchannelLogoutUri"> {
		frontchannelLogoutUri: string;
	}

	/**
	 * Everything the engine needs from storage. Implementations own the database and the
	 * key access; the engine keeps to the protocol rules.
	 */
	export interface Repository {
		getSigningKey(): Promise<JWK.KeyPair[]>;

		findClientById(clientId: string): Promise<
			Nullable<{
				id: string;
				name: string;
				logoutUris: string[];
				/** Whether this client only accepts sign-ins that proved two steps. */
				secondFactorRequired?: boolean;
				/** Seconds after which a sign-in no longer renews, or `null` for no limit. */
				signInMaxAge?: number | null;
			}>
		>;

		/** Every secret that authenticates the client; empty when it has none. */
		findClientSecrets(clientId: string): Promise<ClientSecret[]>;

		/**
		 * Records that a secret just authenticated its client, given as it was read so a recent
		 * use needs no write.
		 */
		recordClientSecretUse(secret: ClientSecret): Promise<void>;

		/**
		 * Resolves a registered post-logout address to a client by exact equality on the
		 * stored logout URI, or `null` when nobody registered it. It answers only whether
		 * the address is registered, so a shared one resolves to any single stable client.
		 */
		findClientByLogoutUri(logoutUri: string): Promise<
			Nullable<{
				id: string;
				name: string;
				logoutUris: string[];
			}>
		>;

		/** Resolves a session by its public id, the value relying parties see as `sid`. */
		findSessionById(sessionId: string): Promise<Nullable<Session>>;

		/** Resolves the session a presented refresh token belongs to. */
		findSessionByRefreshToken(refreshToken: string): Promise<Nullable<Session>>;

		/**
		 * Mints a session's refresh token, keeping only what verifies it, so the returned
		 * value is the one copy; `null` when the session no longer exists.
		 */
		issueRefreshToken(sessionId: string): Promise<Nullable<string>>;

		findAuthorizationCodeData(code: string): Promise<
			Nullable<{
				clientId: string;
				subjectId: string;
				sessionId: string;
				/** The address the code was sent to, which redeeming it has to name again. */
				redirectUri: string;
				pkce: { challenge: string; method: "S256" | "plain" } | null;
				nonce: string | null;
				scope: string[];
				authTime?: number;
			}>
		>;

		deleteSessionBySubjectId(subjectId: string): Promise<void>;
		deleteSessionById(sessionId: string): Promise<void>;
		touchSession(sessionId: string): Promise<void>;

		findSubjectById(subjectId: string): Promise<Nullable<Subject>>;

		findSubjectByEmail(email: string): Promise<Nullable<Subject>>;
		findCredential(subjectId: string): Promise<Nullable<Credential>>;
		/**
		 * Replaces the stored hash for a subject that already has a credential. Called
		 * after a password verified, to retire a hash written under an older scheme; it
		 * updates an existing row only, since a missing credential means no password yet.
		 */
		updateCredentialPasswordHash(subjectId: string, passwordHash: string): Promise<void>;

		createSession(
			subjectId: string,
			clientId: string,
			ip: string | null,
			ua: string | null,
			scope: string[],
			authentication?: Authentication,
			supportRequestId?: string | null,
		): Promise<{ id: string }>;

		findOrCreateGrant(subjectId: string, clientId: string): Promise<Grant>;

		storeAuthorizationCode(
			code: string,
			data: {
				clientId: string;
				subjectId: string;
				sessionId: string;
				/** The address the code was sent to, which redeeming it has to name again. */
				redirectUri: string;
				pkce: { challenge: string; method: "S256" | "plain" } | null;
				nonce: string | null;
				scope: string[];
				authTime: number;
			},
		): Promise<void>;

		findSessionsForBackchannelLogout(
			subjectId: string,
			excludeClientId?: string,
		): Promise<SessionWithClient[]>;

		findSessionsForFrontchannelLogout(
			subjectId: string,
			excludeClientId?: string,
		): Promise<SessionWithClient[]>;
	}

	/**
	 * A subject's sign-in with one client. `id` is public: it is the `sid` logout
	 * notifications carry, and it never authenticates anything on its own.
	 */
	export interface Session {
		id: string;
		clientId: string;
		subjectId: string;
		expiresAt: Date;
		createdAt: Date;
		scope: string[];
		/** How its person signed in; absent for a session that recorded nothing. */
		authentication?: Authentication;
		/** Who is acting for its person, when it is an administrator's visit. */
		delegation?: Delegation | null;
	}

	/** When and how a person proved who they are, which the ID tokens of the session report. */
	export interface Authentication {
		/** When the first step was proved. */
		authenticatedAt: Date | null;
		/** When the second step was proved, or `null` when only one was. */
		secondFactorAt: Date | null;
		/** RFC 8176 `amr` values, one per way used. */
		methods: string[];
		/** When the sign-in it was carried over from ends, which the new session does not outlive. */
		expiresAt?: Date | null;
	}

	/** A PKCE challenge (RFC 7636), bound to a code so only its issuer can redeem it. */
	export interface Pkce {
		challenge: string;
		method: "S256" | "plain";
	}

	/** The authorization request an issued code has to carry back to the relying party. */
	export interface GenerateAuthzCodeInput {
		subjectId: string;
		clientId: string;
		ip: string | null;
		ua: string | null;
		redirectUri: string;
		state: string;
		nonce?: string | null;
		scope?: string[];
		responseMode?: "query" | "fragment" | "form_post";
		/**
		 * The challenge the client committed to on the authorization request, stored with
		 * the code so redeeming it requires the matching verifier. `null` or absent leaves
		 * the code redeemable on its own, for clients that skip PKCE.
		 */
		pkce?: Pkce | null;
		/** How the person signed in, recorded on the session; absent means just now, by means unknown. */
		authentication?: Authentication;
		/** The support request the code opens a visit for, which records no consent by the person. */
		supportRequestId?: string | null;
	}

	/** Where to send the browser next, and with which parameters, after issuing a code. */
	export interface AuthzCodeResult {
		redirectUri: string;
		params: Record<string, string>;
		responseMode: "query" | "fragment" | "form_post";
		subjectId: string;
		/** The session this code was issued on. */
		sessionId: string;
	}

	/** One relying party's front-channel logout URL, ready to be loaded in a hidden iframe. */
	export interface FrontchannelLogoutUrl {
		clientId: string;
		url: string;
	}
}

/**
 * The authorization server's protocol engine. One instance is built per issuer over a
 * repository; every endpoint delegates its rules here.
 */
export class OIDC {
	/**
	 * Base class of every failure the engine throws, so a caller can catch the whole
	 * family and read `code`/`description` straight into an OAuth error envelope.
	 */
	static Error = OAuth2Error;
	/** Unknown client, or client credentials that did not check out. */
	static InvalidClientError = InvalidClientError;
	/** Expired, unknown, or mismatched code, refresh token or session. */
	static InvalidGrantError = InvalidGrantError;
	/** Missing or contradictory request parameters. */
	static InvalidRequestError = InvalidRequestError;
	/** A scope outside what this server grants. */
	static InvalidScopeError = InvalidScopeError;
	/** A known client attempting something outside its permissions. */
	static UnauthorizedClientError = UnauthorizedClientError;
	/** A `grant_type` outside what this server implements. */
	static UnsupportedGrantTypeError = UnsupportedGrantTypeError;
	/** A `response_type` outside what this server implements. */
	static UnsupportedResponseTypeError = UnsupportedResponseTypeError;
	/** Authentication was refused, typically wrong credentials. */
	static AccessDeniedError = AccessDeniedError;
	/** The engine itself failed while handling a well-formed request. */
	static InternalServerError = InternalServerError;
	/** A bearer token that is unusable at a protected endpoint, e.g. missing a required scope. */
	static InvalidTokenError = InvalidTokenError;

	/** The access-token value object, exposed so callers verify tokens with the same class the engine mints. */
	static AccessToken = AccessToken;

	/** The ID-token value object, exposed so callers decode tokens with the same class the engine mints. */
	static IdToken = IdToken;

	/**
	 * @param issuer - The `iss` value written into tokens and compared when verifying them.
	 * @param repository - Storage and signing keys the engine reads and writes through.
	 * @param log - Where the failures the engine recovers from while answering a request are recorded.
	 */
	constructor(
		private issuer: string,
		private repository: OIDC.Repository,
		private log: OIDC.Log,
	) {}

	/**
	 * Runs one of the three supported grants and returns its token response. Failures
	 * are thrown: each is a protocol error a controller turns into an OAuth error
	 * envelope, and the thrown class carries the exact `error` code to report.
	 *
	 * @param args - The grant to run, discriminated by `type`.
	 * @throws {OAuth2Error} For any protocol failure, including an unknown grant type.
	 */
	async token(
		args:
			| {
					type: "authorization_code";
					code: string;
					redirectUri: string;
					codeVerifier?: string;
					clientId?: string;
					clientSecret?: string;
			  }
			| {
					type: "refresh_token";
					refreshToken: string;
					clientId: string;
					clientSecret: string;
			  }
			| {
					type: "client_credentials";
					resource: string[];
					clientId: string;
					clientSecret: string;
			  },
	) {
		if (args.type === "authorization_code") {
			return await this.authorizationCodeGrant(args);
		}

		if (args.type === "refresh_token") {
			return await this.refreshTokenGrant(args);
		}

		if (args.type === "client_credentials") {
			return await this.clientCredentialsGrant(args);
		}

		throw new UnsupportedGrantTypeError("Invalid grant type");
	}

	/**
	 * Revokes a refresh token by deleting the session it names (RFC 7009). An unknown
	 * token succeeds silently, as the specification requires, so a client cannot probe
	 * which tokens exist; an access-token hint is ignored, as those expire on their own.
	 *
	 * @throws {InvalidClientError} When the client credentials do not check out.
	 * @throws {UnauthorizedClientError} When the token belongs to a different client.
	 */
	async revoke(args: {
		clientId: string;
		clientSecret: string;
		token: string;
		tokenTypeHint?: "access_token" | "refresh_token";
	}) {
		let client = await this.repository.findClientById(args.clientId);
		if (!client || !(await this.verifyClientSecret(client.id, args.clientSecret))) {
			throw new InvalidClientError("Invalid client credentials");
		}

		if (args.tokenTypeHint === "access_token") {
			return;
		}

		let session = await this.repository.findSessionByRefreshToken(args.token);
		if (!session) {
			return;
		}

		if (session.clientId !== args.clientId) {
			throw new UnauthorizedClientError();
		}

		await this.repository.deleteSessionById(session.id);
	}

	/**
	 * Reports whether a token is currently usable, and its claims when it is (RFC 7662), to the
	 * client it was issued to or one its audience names. Any other token reads inactive, staying
	 * silent about why; a key store that cannot answer is reported as this server failing.
	 *
	 * @returns The token's claims, with an identifier a token predates — such as the `client_id` claim — reported as absent, which keeps that token usable for the rest of its lifetime.
	 * @throws {InvalidClientError} When the client credentials do not check out.
	 * @throws {InternalServerError} When the signing keys are unavailable, so the answer describes this server as the reason.
	 */
	async introspect(args: {
		clientId: string;
		clientSecret: string;
		token: string;
		tokenTypeHint?: "access_token" | "refresh_token";
	}): Promise<
		| { active: false }
		| {
				active: true;
				sub: string;
				client_id?: string;
				exp: number;
				iat: number;
				iss: string;
				aud?: string | string[];
				token_type: "Bearer";
				/** Who is acting for `sub`, and what they may do, in an administrator's visit. */
				act?: { sub: string; name: string };
				support_access?: SupportAccess;
		  }
	> {
		let client = await this.repository.findClientById(args.clientId);
		if (!client || !(await this.verifyClientSecret(client.id, args.clientSecret))) {
			throw new InvalidClientError("Invalid client credentials");
		}

		if (args.tokenTypeHint !== "access_token") {
			let session = await this.repository.findSessionByRefreshToken(args.token);
			if (session && session.expiresAt > new Date()) {
				if (session.clientId !== args.clientId) return { active: false };

				return {
					active: true,
					sub: session.subjectId,
					client_id: session.clientId,
					exp: toUnixSeconds(session.expiresAt),
					iat: toUnixSeconds(subtract(session.expiresAt, SESSION_TTL)),
					iss: this.issuer,
					aud: session.clientId,
					token_type: "Bearer",
				};
			}
		}

		let signingKeys = await wrap(() => this.repository.getSigningKey());

		if (isFailure(signingKeys)) {
			this.log.warn("oidc.introspect.signing_key_failed", {
				clientId: args.clientId,
				error: signingKeys.error.message,
			});

			throw new InternalServerError();
		}

		let accessToken = await wrap(() =>
			AccessToken.verify(args.token, signingKeys.data, {
				issuer: this.issuer,
				algorithms: [JWK.Algorithm.ES256],
			}),
		);

		if (isFailure(accessToken)) return { active: false };
		if (!isIssuedToOrFor(accessToken.data, args.clientId)) return { active: false };

		let delegation = await this.delegationOf(accessToken.data);
		if (accessToken.data.sessionId && !delegation) return { active: false };

		return {
			active: true,
			sub: accessToken.data.subject,
			client_id: accessToken.data.clientId ?? undefined,
			exp: accessToken.data.expirationTime,
			iat: toUnixSeconds(accessToken.data.issuedAt),
			iss: accessToken.data.issuer,
			aud: accessToken.data.audience ?? undefined,
			token_type: "Bearer",
			...(delegation && actorClaims(delegation)),
		};
	}

	/**
	 * Resolves a bearer access token to its subject and the scopes it was granted, so
	 * the caller decides which claims each scope entitles the client to. Requiring
	 * `openid` limits the answer to tokens issued on behalf of an end user.
	 *
	 * @throws When the token fails signature, issuer or expiry verification.
	 * @throws {InvalidTokenError} When the token was not issued with the `openid` scope.
	 * @throws {InternalServerError} When the signing keys are unavailable, so the answer names this server as the reason.
	 */
	async userinfo(args: { accessToken: string; clientId?: string }) {
		let signingKeys = await wrap(() => this.repository.getSigningKey());

		if (isFailure(signingKeys)) {
			this.log.warn("oidc.userinfo.signing_key_failed", { error: signingKeys.error.message });

			throw new InternalServerError();
		}

		let accessToken = await AccessToken.verify(args.accessToken, signingKeys.data, {
			issuer: this.issuer,
			algorithms: [JWK.Algorithm.ES256],
		});

		let scope = accessToken.scopes;
		if (!scope.includes("openid")) {
			throw new InvalidTokenError("The access token was not issued with the openid scope");
		}

		let delegation = await this.delegationOf(accessToken);
		if (accessToken.sessionId && !delegation) throw new InvalidTokenError("The visit has ended");

		let subject = await this.repository.findSubjectById(accessToken.subject);

		return { subject, scope, actor: delegation ? actorClaims(delegation) : null };
	}

	/**
	 * Who is acting through an access token, read from the visit it belongs to, so a token stops
	 * working the moment its visit ends. `null` for a person's own token and for an ended visit.
	 */
	private async delegationOf(token: AccessToken): Promise<Delegation | null> {
		if (!token.sessionId) return null;
		let session = await this.repository.findSessionById(token.sessionId);
		if (!session || elapsed(session.expiresAt) > 0) return null;
		return session.delegation ?? null;
	}

	/**
	 * Ends every session of the subject this browser is signed in as, so sign-out is global across
	 * relying parties; a hint from a signed-out browser only earns the redirect, and one from a
	 * visit ends that visit alone. Only a registered logout URI becomes the redirect.
	 *
	 * @returns The subject logged out, the initiating client, the verified redirect to honor if any, and whom to notify.
	 * @throws {InvalidRequestError} When the hint is unusable, neither hint nor session is given, or a parameter contradicts the hint.
	 */
	async logout(args: {
		idTokenHint?: string;
		postLogoutRedirectUri?: string;
		sessionSubject?: string;
		clientId?: string;
		state?: string;
	}) {
		let subjectId: string;
		let clientId: string | undefined;
		let client: Awaited<ReturnType<typeof this.repository.findClientById>> | null = null;

		if (args.idTokenHint) {
			let hinted = await this.subjectAndClientFromIdTokenHint(args.idTokenHint, args.clientId);

			subjectId = hinted.subjectId;
			clientId = hinted.clientId;
			client = await this.repository.findClientById(hinted.clientId);

			if (hinted.visitId) {
				await this.repository.deleteSessionById(hinted.visitId);
				let { postLogoutRedirectUri } = args;
				return {
					subjectId,
					clientId,
					visitId: hinted.visitId,
					redirectUri: client?.logoutUris.find((uri) => uri === postLogoutRedirectUri),
					backchannelSessions: [],
					frontchannelUrls: [],
				};
			}
		} else if (args.sessionSubject) {
			subjectId = args.sessionSubject;
			clientId = args.clientId;

			if (args.clientId) {
				client = await this.repository.findClientById(args.clientId);
			}
		} else {
			throw new InvalidRequestError("id_token_hint or session subject required");
		}

		let subject = await this.repository.findSubjectById(subjectId);
		if (!subject) throw new InvalidRequestError("Invalid subject");

		let redirectUri: string | undefined;

		if (args.postLogoutRedirectUri) {
			let registrant = client?.logoutUris.includes(args.postLogoutRedirectUri)
				? client
				: await this.repository.findClientByLogoutUri(args.postLogoutRedirectUri);

			if (registrant) redirectUri = args.postLogoutRedirectUri;
		}

		if (args.sessionSubject && args.sessionSubject !== subject.id) {
			throw new InvalidRequestError("Invalid session subject");
		}

		if (!args.sessionSubject) {
			return {
				subjectId: subject.id,
				clientId,
				visitId: null,
				redirectUri,
				backchannelSessions: [],
				frontchannelUrls: [],
			};
		}

		let [backchannelSessions, frontchannelSessions] = await Promise.all([
			this.repository.findSessionsForBackchannelLogout(subject.id, clientId),
			this.repository.findSessionsForFrontchannelLogout(subject.id, clientId),
		]);

		await this.repository.deleteSessionBySubjectId(subject.id);

		return {
			subjectId: subject.id,
			clientId,
			visitId: null,
			redirectUri,
			backchannelSessions,
			frontchannelUrls: this.buildFrontchannelLogoutUrls(frontchannelSessions),
		};
	}

	/**
	 * A refusal records the reason verification failed, so a cause shared by every client — a
	 * retired signing key, say — stays legible behind the single answer the specification allows.
	 * A hint whose audience contradicts the request's `client_id` is refused too.
	 *
	 * @param hint - The `id_token_hint` as received.
	 * @param requestedClientId - The `client_id` the request carried, recorded with a refusal.
	 * @returns The subject the hint identifies, the relying party it was issued to, and the visit it belongs to.
	 * @throws {InvalidRequestError} When verification fails, the hint names no single subject and audience, or its audience contradicts `client_id`.
	 */
	private async subjectAndClientFromIdTokenHint(
		hint: string,
		requestedClientId?: string,
	): Promise<{ subjectId: string; clientId: string; visitId: string | null }> {
		let signingKeys = await this.repository.getSigningKey();

		let verified = await wrap(() =>
			IdToken.verify(hint, signingKeys, {
				issuer: this.issuer,
				algorithms: [JWK.Algorithm.ES256],
				clockTolerance: ID_TOKEN_HINT_CLOCK_TOLERANCE,
			}),
		);

		if (isFailure(verified)) {
			this.log.warn("oidc.logout.hint_verification_failed", {
				clientId: requestedClientId,
				error: verified.error.message,
			});

			throw new InvalidRequestError("Invalid id_token_hint");
		}

		let idToken = verified.data;

		if (!idToken.subject) throw new InvalidRequestError("Invalid subject");
		if (!idToken.audience) throw new InvalidRequestError("Invalid audience");
		if (Array.isArray(idToken.audience)) throw new InvalidRequestError("Invalid audience");

		if (requestedClientId && requestedClientId !== idToken.audience) {
			throw new InvalidRequestError("client_id does not match id_token_hint audience");
		}

		return {
			subjectId: idToken.subject,
			clientId: idToken.audience,
			visitId: idToken.visitId,
		};
	}

	/**
	 * Opens a session, records consent, and issues a single-use authorization code for
	 * the relying party to redeem. A failure becomes an `error=` parameter on the client's
	 * redirect URI, so it carries a fixed description and reports its detail to the log.
	 *
	 * @param input - The subject, client, and authorization request being answered.
	 * @returns The redirect carrying the code, or the failure to redirect in its place.
	 */
	async generateAuthzCode(input: OIDC.GenerateAuthzCodeInput) {
		let issued = await wrap(async () => {
			let authTime = latestProof(input.authentication) ?? toUnixSeconds(Date.now());

			let visit = input.supportRequestId ?? null;
			let [session, _grant] = await Promise.all([
				this.repository.createSession(
					input.subjectId,
					input.clientId,
					input.ip,
					input.ua,
					input.scope ?? ["openid"],
					input.authentication,
					visit,
				),
				visit ? null : this.repository.findOrCreateGrant(input.subjectId, input.clientId),
			]);

			let code = randomToken();
			await this.repository.storeAuthorizationCode(code, {
				clientId: input.clientId,
				subjectId: input.subjectId,
				sessionId: session.id,
				redirectUri: input.redirectUri,
				pkce: input.pkce ?? null,
				nonce: input.nonce ?? null,
				scope: input.scope ?? ["openid"],
				authTime,
			});

			return {
				redirectUri: input.redirectUri,
				params: { code, state: input.state },
				responseMode: input.responseMode ?? "query",
				subjectId: input.subjectId,
				sessionId: session.id,
			};
		});

		if (isFailure(issued)) {
			this.log.warn("oidc.authorize.code_issue_failed", {
				clientId: input.clientId,
				subjectId: input.subjectId,
				error: issued.error.message,
			});

			return failure(new InternalServerError());
		}

		return success(issued.data);
	}

	/**
	 * Checks an email address and password against the stored credential. Every refusal is the
	 * same answer after the same amount of hashing, so neither the reply nor its timing says
	 * whether the address has an account or a password.
	 *
	 * @returns The subject's id, or why the sign-in was refused.
	 */
	async verifyCredential(email: string, secret: string) {
		let subject = await this.repository.findSubjectByEmail(email);
		let credential = subject ? await this.repository.findCredential(subject.id) : null;

		if (!subject || !credential || credential.verifiedAt === null) {
			await password.hash(secret);
			return failure(new AccessDeniedError("Invalid email or password."));
		}

		let passwordValid = await password.verify(credential.passwordHash, secret);
		if (isFailure(passwordValid) || !passwordValid.data) {
			return failure(new AccessDeniedError("Invalid email or password."));
		}

		await this.upgradePasswordHash(subject.id, credential.passwordHash, secret);
		return success(subject.id);
	}

	/**
	 * Completes a social sign-in whose identity has already been resolved to a subject.
	 *
	 * Identical to issuing a code directly — the provider handshake happens outside the
	 * engine — and exists so the login controllers read the same either way.
	 */
	async loginWithProvider(input: OIDC.GenerateAuthzCodeInput) {
		return await this.generateAuthzCode(input);
	}

	/**
	 * Notifies every relying party with a back-channel logout URI that a subject signed out,
	 * skipping the client that initiated the logout. Reaching them is best effort throughout —
	 * reading them included — and every failure is reported, so the sign-out still completes.
	 */
	async sendBackchannelLogoutTokens(subjectId: string, excludeClientId?: string): Promise<void> {
		let sessions = await wrap(() =>
			this.repository.findSessionsForBackchannelLogout(subjectId, excludeClientId),
		);

		if (isFailure(sessions)) {
			this.log.warn("oidc.logout.backchannel_lookup_failed", {
				subjectId,
				error: sessions.error.message,
			});

			return;
		}

		await this.deliverBackchannelLogoutTokens(subjectId, sessions.data);
	}

	/**
	 * Delivers back-channel logout tokens to an already-collected set of sessions, since
	 * the RP-initiated flow reads them before deleting them. Every recipient is attempted,
	 * each failure is reported, and the person's sign-out completes on its own terms.
	 *
	 * @param sessions - Sessions to notify, already filtered to exclude the initiating client.
	 */
	async deliverBackchannelLogoutTokens(
		subjectId: string,
		sessions: OIDC.SessionWithClient[],
	): Promise<void> {
		let recipients = sessions.filter(
			(session): session is OIDC.BackchannelRecipient => session.backchannelLogoutUri !== null,
		);

		if (recipients.length === 0) return;

		let signingKeys = await wrap(() => this.repository.getSigningKey());

		if (isFailure(signingKeys)) {
			this.log.warn("oidc.logout.backchannel_signing_failed", {
				subjectId,
				recipient_count: recipients.length,
				error: signingKeys.error.message,
			});

			return;
		}

		let keys = signingKeys.data;

		let deliveries = await Promise.all(
			recipients.map((recipient) => this.deliverBackchannelLogoutToken(subjectId, recipient, keys)),
		);

		for (let delivery of deliveries) {
			if (delivery.outcome === "refused") {
				this.log.warn("oidc.logout.backchannel_refused", {
					subjectId,
					clientId: delivery.clientId,
					host: delivery.host,
					status: delivery.status,
				});
			}

			if (delivery.outcome === "unreachable") {
				this.log.warn("oidc.logout.backchannel_unreachable", {
					subjectId,
					clientId: delivery.clientId,
					host: delivery.host,
					error: delivery.error,
				});
			}
		}
	}

	/**
	 * Sends one relying party its logout token and answers with what the endpoint did,
	 * settling for every outcome so each recipient's fate stays its own.
	 *
	 * @param recipient - The session to notify, joined to its client's logout configuration.
	 * @param signingKeys - Keys the logout token is signed with.
	 */
	private async deliverBackchannelLogoutToken(
		subjectId: string,
		recipient: OIDC.BackchannelRecipient,
		signingKeys: JWK.KeyPair[],
	): Promise<BackchannelDelivery> {
		let clientId = recipient.clientId;
		let host = endpointHost(recipient.backchannelLogoutUri);

		let response = await wrap(async () => {
			let sessionId =
				recipient.visit || recipient.backchannelLogoutSessionRequired === "true"
					? recipient.sessionId
					: undefined;

			let logoutToken = LogoutToken.generate(
				recipient.visit ? null : subjectId,
				clientId,
				sessionId,
			);
			let signedToken = await logoutToken.sign(JWK.Algorithm.ES256, signingKeys);

			return await fetch(recipient.backchannelLogoutUri, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams({ logout_token: signedToken }),
			});
		});

		if (isFailure(response)) {
			return { clientId, host, outcome: "unreachable", error: response.error.message };
		}

		if (!response.data.ok) {
			return { clientId, host, outcome: "refused", status: response.data.status };
		}

		return { clientId, host, outcome: "delivered" };
	}

	/**
	 * Builds the front-channel logout URLs to load in hidden iframes, one per relying
	 * party that registered one, skipping the initiating client. `sid` rides along for
	 * clients that asked for session-specific logout, keeping ids with their own client.
	 */
	async getFrontchannelLogoutUrls(
		subjectId: string,
		excludeClientId?: string,
	): Promise<OIDC.FrontchannelLogoutUrl[]> {
		let sessions = await this.repository.findSessionsForFrontchannelLogout(
			subjectId,
			excludeClientId,
		);

		return this.buildFrontchannelLogoutUrls(sessions);
	}

	/**
	 * Turns already-collected sessions into the iframe URLs the browser loads, so the flow
	 * builds the list from sessions it read before deleting them. A stored address that fails
	 * to parse is reported and skipped, so one client's configuration ends only its own frame.
	 *
	 * @param sessions - Sessions to notify, already filtered to exclude the initiating client.
	 */
	private buildFrontchannelLogoutUrls(
		sessions: OIDC.SessionWithClient[],
	): OIDC.FrontchannelLogoutUrl[] {
		let recipients = sessions.filter(
			(session): session is OIDC.FrontchannelRecipient => session.frontchannelLogoutUri !== null,
		);

		let urls: OIDC.FrontchannelLogoutUrl[] = [];

		for (let recipient of recipients) {
			let logoutUrl = wrap(() => new URL(recipient.frontchannelLogoutUri));

			if (isFailure(logoutUrl)) {
				this.log.warn("oidc.logout.frontchannel_uri_invalid", {
					clientId: recipient.clientId,
					error: logoutUrl.error.message,
				});

				continue;
			}

			logoutUrl.data.searchParams.set("iss", `https://${this.issuer}`);

			if (recipient.frontchannelLogoutSessionRequired === "true") {
				logoutUrl.data.searchParams.set("sid", recipient.sessionId);
			}

			urls.push({
				clientId: recipient.clientId,
				url: logoutUrl.data.toString(),
			});
		}

		return urls;
	}

	/** The engine's share of the discovery document: what this instance can actually do. */
	get wellKnown() {
		return {
			issuer: this.issuer,
			code_challenge_methods_supported: ["S256", "plain"],
			id_token_signing_alg_values_supported: [JWK.Algorithm.ES256],
			request_parameter_supported: false,
			request_uri_parameter_supported: false,
			response_types_supported: ["code", "token"],
			scopes_supported: [] as string[],
		};
	}

	/** The public JWKS for the current signing keys, as relying parties fetch it. */
	get jwks() {
		return this.repository.getSigningKey().then(JWK.toJSON);
	}

	/**
	 * Whether the presented secret is one of the client's. Every secret is compared, so the time
	 * taken tells nothing about which one matched, and a client without secrets never
	 * authenticates. The use is recorded, and a failed write is logged while the request goes on.
	 */
	private async verifyClientSecret(clientId: string, presented: string): Promise<boolean> {
		if (!presented) return false;

		let matched: OIDC.ClientSecret | null = null;
		for (let candidate of await this.repository.findClientSecrets(clientId)) {
			if (timingSafeEqual(candidate.secret, presented)) matched = candidate;
		}
		if (!matched) return false;

		let used = matched;
		let recorded = await wrap(() => this.repository.recordClientSecretUse(used));
		if (isFailure(recorded)) {
			this.log.warn("oidc.client.secret_use_not_recorded", {
				clientId,
				secretId: used.id,
				error: recorded.error.message,
			});
		}

		return true;
	}

	/**
	 * Redeems an authorization code. A refresh token, minted here, rides along only for a request
	 * that asked for `offline_access` (OIDC Core §11), and the response names the scope it
	 * granted (RFC 6749 §3.3). The redirect URI must repeat the authorization request's (§4.1.3).
	 */
	private async authorizationCodeGrant(args: {
		code: string;
		redirectUri: string;
		codeVerifier?: string;
		clientId?: string;
		clientSecret?: string;
	}) {
		let authz = await this.repository.findAuthorizationCodeData(args.code);
		if (!authz) throw new InvalidGrantError("Code has expired or is invalid");

		let { clientId, subjectId, sessionId, pkce } = authz;

		let [client, session] = await Promise.all([
			this.repository.findClientById(clientId),
			this.repository.findSessionById(sessionId),
		]);

		if (!client) throw new InvalidClientError("Client not found");
		if (!session) throw new InvalidGrantError("Session not found");
		if (elapsed(session.expiresAt) > 0) {
			throw new InvalidGrantError("Session has expired");
		}

		if (!args.clientId || !args.clientSecret) {
			throw new InvalidClientError("Client authentication required");
		}
		if (args.clientId !== clientId) {
			throw new InvalidClientError("Client ID mismatch");
		}
		if (!(await this.verifyClientSecret(client.id, args.clientSecret))) {
			throw new InvalidClientError("Invalid client credentials");
		}

		if (authz.redirectUri !== args.redirectUri) {
			throw new InvalidGrantError("Redirect URI mismatch");
		}

		if (pkce) {
			if (!args.codeVerifier) {
				throw new InvalidRequestError("Missing code_verifier");
			}

			if (pkce.method === "S256") {
				let matches = await CodeChallenge.validate(args.codeVerifier, pkce.challenge, pkce.method);

				if (isFailure(matches)) {
					this.log.warn("oidc.token.pkce_digest_failed", {
						clientId,
						error: matches.error.message,
					});

					throw new InternalServerError();
				}

				if (!matches.data) throw new InvalidGrantError("PKCE validation failed");
			} else if (pkce.method === "plain") {
				if (args.codeVerifier !== pkce.challenge) {
					throw new InvalidGrantError("PKCE validation failed");
				}
			} else {
				throw new InvalidRequestError("Unsupported PKCE method");
			}
		} else if (args.codeVerifier) {
			throw new InvalidGrantError("Code was issued without a code_challenge");
		}

		let subject = await this.repository.findSubjectById(subjectId);
		if (!subject) throw new InvalidGrantError("Subject not found");

		let accessToken = await this.signJWT(
			AccessToken.generate({
				audience: clientId,
				subjectId,
				clientId,
				scope: authz.scope,
				delegation: session.delegation,
			}),
		);

		let idToken = await this.signJWT(
			IdToken.generate(
				{
					id: subject.id,
					email: subject.emailAddress,
					avatar: subject.avatar,
					username: subject.username,
					displayName: subject.displayName,
					emailVerified: subject.emailVerifiedAt !== null,
					locale: subject.locale,
					timezone: subject.timezone,
				},
				{ id: authz.clientId },
				{
					nonce: authz.nonce,
					scope: authz.scope,
					authTime: authz.authTime,
					delegation: session.delegation,
					...authenticationClaims(session.authentication),
				},
			),
		);

		let refreshToken: string | null = null;

		if (authz.scope.includes("offline_access")) {
			refreshToken = await this.repository.issueRefreshToken(session.id);
			if (!refreshToken) throw new InvalidGrantError("Session not found");
		}

		return {
			access_token: accessToken,
			token_type: "Bearer" as const,
			...(refreshToken && { refresh_token: refreshToken }),
			expires_in: lifetimeOf(session.delegation),
			id_token: idToken,
			scope: authz.scope.join(" "),
		};
	}

	/**
	 * Issues a service access token to a client acting for itself. No resource owner takes
	 * part, so RFC 9068 §2.2.1 has `sub` name the client, and that is what marks the token
	 * as a service one downstream.
	 */
	private async clientCredentialsGrant(args: {
		resource: string[];
		clientId: string;
		clientSecret: string;
	}) {
		let client = await this.repository.findClientById(args.clientId);
		if (!client) throw new InvalidClientError("Client is not registered");

		if (!(await this.verifyClientSecret(client.id, args.clientSecret))) {
			throw new InvalidClientError("Client is not registered");
		}

		let accessToken = await this.signJWT(
			AccessToken.generate({
				audience: [this.issuer, ...args.resource],
				subjectId: args.clientId,
				clientId: args.clientId,
			}),
		);

		return {
			access_token: accessToken,
			token_type: "Bearer" as const,
			expires_in: AccessToken.ttl,
		};
	}

	/**
	 * Reissues access and id tokens with the scope the session was originally granted, keeping
	 * the scope-gated claims (`picture`, `name`) the client got at sign-in. Only the client the
	 * token was issued to may redeem it, and only once it authenticates (RFC 6749 §6).
	 *
	 * @throws {InvalidClientError} When the client credentials do not check out.
	 * @throws {InvalidGrantError} When the token is unknown, expired, issued to another client, or from a sign-in its client no longer accepts: one without the second step, or too old.
	 */
	private async refreshTokenGrant(args: {
		refreshToken: string;
		clientId: string;
		clientSecret: string;
	}) {
		let client = await this.repository.findClientById(args.clientId);
		if (!client || !(await this.verifyClientSecret(client.id, args.clientSecret))) {
			throw new InvalidClientError("Invalid client credentials");
		}

		let session = await this.repository.findSessionByRefreshToken(args.refreshToken);
		if (!session || session.clientId !== client.id) {
			throw new InvalidGrantError("Invalid or expired refresh token");
		}

		if (elapsed(session.expiresAt) > 0) {
			throw new InvalidGrantError("Session has expired");
		}

		if (client.secondFactorRequired && !session.authentication?.secondFactorAt) {
			throw new InvalidGrantError("This client requires a second authentication step");
		}

		let provedAt = latestProof(session.authentication) ?? toUnixSeconds(session.createdAt);
		if (client.signInMaxAge && toUnixSeconds(new Date()) - provedAt > client.signInMaxAge) {
			throw new InvalidGrantError("This client requires a more recent sign-in");
		}

		await this.repository.touchSession(session.id);

		let subject = await this.repository.findSubjectById(session.subjectId);
		if (!subject) throw new InvalidGrantError("Subject not found");

		let accessToken = await this.signJWT(
			AccessToken.generate({
				audience: session.clientId,
				subjectId: session.subjectId,
				clientId: session.clientId,
				scope: session.scope,
			}),
		);

		let authTime = provedAt;

		let idToken = await this.signJWT(
			IdToken.generate(
				{
					id: subject.id,
					email: subject.emailAddress,
					avatar: subject.avatar,
					username: subject.username,
					displayName: subject.displayName,
					emailVerified: subject.emailVerifiedAt !== null,
					locale: subject.locale,
					timezone: subject.timezone,
				},
				{ id: session.clientId },
				{ authTime, scope: session.scope, ...authenticationClaims(session.authentication) },
			),
		);

		return {
			access_token: accessToken,
			token_type: "Bearer" as const,
			expires_in: AccessToken.ttl,
			refresh_token: args.refreshToken,
			id_token: idToken,
		};
	}

	private async signJWT(jwt: JWT) {
		return await jwt.sign(JWK.Algorithm.ES256, await this.repository.getSigningKey());
	}

	/**
	 * Replaces a stored hash that is behind current policy, at the one moment the plaintext
	 * exists: a successful sign-in. Correct credentials authenticate even when the upgrade
	 * fails, and every failure is reported, so a migration stuck on one is visible.
	 *
	 * @param subjectId - Owner of the credential being upgraded, and the only identifier logged.
	 * @param stored - The hash that was just verified.
	 * @param plaintext - The password that verified against it.
	 */
	private async upgradePasswordHash(
		subjectId: string,
		stored: string,
		plaintext: string,
	): Promise<void> {
		if (!password.needsRehash(stored)) return;

		let rehashed = await password.hash(plaintext);
		if (isFailure(rehashed)) {
			this.log.warn("auth.password_rehash_failed", {
				subjectId,
				error: rehashed.error.message,
			});
			return;
		}

		let written = await wrap(() =>
			this.repository.updateCredentialPasswordHash(subjectId, rehashed.data),
		);

		if (isFailure(written)) {
			this.log.warn("auth.password_rehash_write_failed", {
				subjectId,
				error: written.error.message,
			});
		}
	}
}

/** PKCE code challenge derivation and checking (RFC 7636). */
class CodeChallenge {
	/**
	 * Derives the challenge a verifier produces under a method: the unpadded
	 * base64url SHA-256 for `S256`, and the verifier itself for `plain`.
	 *
	 * @param verifier - The `code_verifier` presented at the token endpoint.
	 * @param method - The method recorded with the authorization code.
	 * @returns The derived challenge, or the reason the runtime refused the digest.
	 */
	private static async generate(
		verifier: string,
		method: "S256" | "plain",
	): Promise<Result<string, Error>> {
		if (method === "plain") return success(verifier);

		let digest = await sha256(verifier);
		if (isFailure(digest)) return digest;

		return success(Base64Url.encode(digest.data));
	}

	/**
	 * Checks a verifier against the stored challenge. A grant passes only on a proven
	 * match, and a digest the runtime refuses is reported as its own failure, which keeps
	 * a fault in this server distinct from a verifier that does not match.
	 *
	 * @param verifier - The `code_verifier` presented at the token endpoint.
	 * @param challenge - The `code_challenge` stored with the authorization code.
	 * @param method - The challenge method; defaults to `S256`.
	 * @returns Whether the verifier derives exactly the stored challenge, or the reason the derivation could not be performed.
	 */
	static async validate(
		verifier: string,
		challenge: string,
		method: "S256" | "plain" = "S256",
	): Promise<Result<boolean, Error>> {
		let generatedChallenge = await CodeChallenge.generate(verifier, method);
		if (isFailure(generatedChallenge)) return generatedChallenge;

		return success(timingSafeEqual(generatedChallenge.data, challenge));
	}
}

/**
 * When a person last proved who they are, in seconds: the second step when there was one,
 * since it is the newer of the two. Absent when the session recorded neither.
 */
function latestProof(authentication?: OIDC.Authentication): number | undefined {
	let latest = authentication?.secondFactorAt ?? authentication?.authenticatedAt;
	return latest ? toUnixSeconds(latest) : undefined;
}

/**
 * What an ID token says about how its person signed in. `mfa` joins the methods once two steps
 * were proved, and only then does the token claim the {@link MFA_CONTEXT} context.
 */
function authenticationClaims(authentication?: OIDC.Authentication) {
	if (!authentication) return {};
	let { methods, secondFactorAt } = authentication;
	return secondFactorAt
		? { acr: MFA_CONTEXT, amr: [...methods, "mfa"] }
		: { acr: null, amr: methods };
}

/** The access token's lifetime in seconds: its own, or what is left of the visit it belongs to. */
function lifetimeOf(delegation?: Delegation | null): number {
	if (!delegation) return AccessToken.ttl;
	return Math.max(0, Math.min(AccessToken.ttl, delegation.endsAt - toUnixSeconds(Date.now())));
}

/** Who is acting and what they may do, as the introspection and UserInfo answers report it. */
function actorClaims({ actor, access }: Delegation) {
	return { act: { sub: actor.id, name: actor.name }, support_access: access };
}

/**
 * Names an outbound endpoint by host alone, which is what ties a delivery failure to a
 * relying party's deployment while the rest of the address stays out of the logs.
 *
 * @returns The host, or `null` for an address that no longer parses as a URL.
 */
function endpointHost(uri: string): string | null {
	let url = wrap(() => new URL(uri));

	return isFailure(url) ? null : url.data.host;
}

/**
 * Whether a client may learn about an access token (RFC 7662 §4): the client it was issued
 * to, or a recipient its audience names. A token minted before the `client_id` claim still
 * answers its client, whose id is that token's audience.
 */
function isIssuedToOrFor(token: AccessToken, clientId: string): boolean {
	if (token.clientId === clientId) return true;

	let audience = token.audience;
	return Array.isArray(audience) ? audience.includes(clientId) : audience === clientId;
}
