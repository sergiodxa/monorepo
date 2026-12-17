/**
 * The browser login flow: the authorization redirect, the callback that turns a code
 * into a verified token set, and RP-initiated logout. It owns `state`, PKCE, the `nonce`,
 * and step-up, so every claim an app reads is checked against what the request asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationString } from "@sdxc/duration";
import type { Adapter } from "@sdxc/rate-limit";

import * as s from "@remix-run/data-schema";
import { Base64, Base64Url, randomToken, sha256, sha384, sha512 } from "@sdxc/crypto";
import { toSeconds } from "@sdxc/duration";
import { JWK, JWT } from "@sdxc/jwt";
import { Location } from "@sdxc/location";
import { tooManyRequests } from "@sdxc/rate-limit";
import { isFailure, wrap } from "@sdxc/result";

import type { DPoP } from "./dpop.js";
import type { Issuer } from "./issuer.js";

import { AccessToken } from "./access-token.js";
import { AuthError, AuthErrorCode } from "./auth-error.js";
import { AuthSession } from "./auth-session.js";
import { nonJsonMediaType } from "./content-type.js";
import { IdToken } from "./id-token.js";

/** Milliseconds in a second, the unit `auth_time` and `expires_in` count in. */
const MS_PER_SECOND = 1000;

/** Bytes of entropy behind `state`, the `nonce`, and the PKCE verifier. */
const RANDOM_TOKEN_BYTES = 32;

/** The scopes a login asks for when the caller names none. */
const DEFAULT_SCOPES = ["openid", "profile", "email"];

/** The `amr`/`acr` values that count as more than one factor when none are named. */
const DEFAULT_MFA_VALUES = ["mfa"];

/** Seconds of clock skew tolerated between this server and the issuer. */
const DEFAULT_CLOCK_TOLERANCE_SECONDS = 60;

/** Where a login returns to when the caller named no destination. */
const DEFAULT_RETURN_TO = "/";

/** Prefix the budget for starting a login is counted under. */
const RATE_LIMIT_PREFIX = "auth:authorize";

/**
 * The status the login and logout redirects carry, per RFC 9110 §15.4.4. A form post
 * starts both, and 303 is what tells the browser to reach the destination with a GET
 * rather than repeating the post against it.
 */
const SEE_OTHER_STATUS = 303;

/** What a refused login says to the person who asked for it. */
const RATE_LIMITED_BODY = "Too many sign-in attempts. Try again shortly.";

/**
 * The session key the login transaction occupies. One key holds the whole
 * transaction, which stays on the server, so every field in it is equally trusted.
 */
const TRANSACTION_SESSION_KEY = "auth:transaction";

/**
 * The authorization parameters this class writes itself. A caller-supplied value
 * for any of them is refused, which is what keeps callback correlation — the
 * `state`, the `nonce`, and the PKCE challenge — answering to this class alone.
 */
const RESERVED_AUTHORIZATION_PARAMS = [
	"state",
	"client_id",
	"redirect_uri",
	"response_type",
	"scope",
	"code_challenge",
	"code_challenge_method",
	"nonce",
];

/**
 * The token-request parameters this class writes itself, so a caller cannot
 * redirect the grant or replace the credentials it is presented with.
 */
const RESERVED_TOKEN_PARAMS = [
	"grant_type",
	"code",
	"code_verifier",
	"redirect_uri",
	"refresh_token",
	"client_id",
	"client_secret",
];

/**
 * The claims a profile is built from. `userInfo: "when-missing"` spends its
 * round-trip unless the ID token carries every one of them, so a provider that sends
 * some and withholds the rest still resolves a whole profile.
 */
const PROFILE_CLAIMS = ["name", "email", "preferred_username", "picture"];

/**
 * The digest each signature algorithm's `at_hash` is taken with, per OpenID
 * Connect Core §3.1.3.6; Ed25519 takes SHA-512 under either of its RFC 9864 names.
 * An algorithm absent from this table leaves an `at_hash` uncheckable, and is refused.
 */
const AT_HASH_DIGESTS: Record<string, typeof sha256> = {
	HS256: sha256,
	RS256: sha256,
	ES256: sha256,
	PS256: sha256,
	HS384: sha384,
	RS384: sha384,
	ES384: sha384,
	PS384: sha384,
	HS512: sha512,
	RS512: sha512,
	ES512: sha512,
	PS512: sha512,
	Ed25519: sha512,
	EdDSA: sha512,
};

/** The callback query string, which arrives from the browser and is untrusted. */
const CALLBACK_SCHEMA = s.object({
	code: s.optional(s.string()),
	state: s.optional(s.string()),
	error: s.optional(s.string()),
	error_description: s.optional(s.string()),
	iss: s.optional(s.string()),
});

/** A successful token response, of which only `access_token` is guaranteed. */
const TOKEN_RESPONSE_SCHEMA = s.object({
	access_token: s.string(),
	token_type: s.optional(s.string()),
	expires_in: s.optional(s.number()),
	refresh_token: s.optional(s.string()),
	id_token: s.optional(s.string()),
	scope: s.optional(s.string()),
});

/** The `error`/`error_description` pair RFC 6749 §5.2 answers a refused grant with. */
const TOKEN_ERROR_SCHEMA = s.object({
	error: s.optional(s.string()),
	error_description: s.optional(s.string()),
});

/** The transaction as it is stored, re-read through the schema it was written with. */
const TRANSACTION_SCHEMA = s.object({
	state: s.string(),
	codeVerifier: s.string(),
	nonce: s.string(),
	returnTo: s.string(),
	acrValues: s.nullable(s.array(s.string())),
	maxAge: s.nullable(s.number()),
});

/** The userinfo response, whose `sub` binds it to the ID token beside it. */
const USER_INFO_SCHEMA = s.object({ sub: s.string() }, { unknownKeys: "passthrough" });

/**
 * The redirect both flow legs answer with, which a form post and a link reach alike.
 *
 * @param url - Where the browser is sent.
 */
function seeOther(url: URL): Response {
	return new Response(null, { status: SEE_OTHER_STATUS, headers: { location: url.toString() } });
}

/** A high-entropy opaque value, for the three correlation values a login needs. */
function correlationToken(): string {
	return randomToken({ bytes: RANDOM_TOKEN_BYTES });
}

/**
 * Derives the S256 PKCE challenge, the one method this class offers, so the
 * verifier stays on the server while its digest travels through the browser.
 *
 * @param verifier - The verifier held in the transaction.
 * @returns The challenge to publish on the authorization request.
 * @throws When the runtime declines the digest, which leaves PKCE unavailable and
 *   a login without it open to a code interception.
 */
async function deriveChallenge(verifier: string): Promise<string> {
	let digest = await sha256(verifier);

	if (isFailure(digest)) {
		throw new Error("@sdxc/auth needs a runtime whose WebCrypto computes SHA-256", {
			cause: digest.error,
		});
	}

	return Base64Url.encode(digest.data);
}

/**
 * Reads the `alg` a compact-serialized token declares, which selects the digest
 * its `at_hash` was taken with.
 *
 * @param raw - The compact-serialized token.
 * @returns The declared algorithm, or `null` for a token whose header is unreadable.
 */
function headerAlgorithm(raw: string): string | null {
	let segment = raw.split(".").at(0);
	if (!segment) return null;

	let decoded = Base64Url.decode(segment);
	if (isFailure(decoded)) return null;

	let header = wrap(() => JSON.parse(new TextDecoder().decode(decoded.data)) as unknown);
	if (isFailure(header)) return null;
	if (typeof header.data !== "object" || header.data === null) return null;

	let alg = (header.data as { alg?: unknown }).alg;
	return typeof alg === "string" ? alg : null;
}

/**
 * Computes an access token's `at_hash`: the left half of its digest, per OpenID
 * Connect Core §3.1.3.6.
 *
 * @param accessToken - The access token as the provider serialized it.
 * @param digest - The digest selected by the ID token's `alg`.
 * @throws When the runtime declines the digest, which leaves the binding
 *   unverifiable and the login refused. The fault is local, so it is reported as
 *   the environment failure it is rather than as a claim about the provider's token.
 */
async function computeAtHash(accessToken: string, digest: typeof sha256): Promise<string> {
	let hash = await digest(accessToken);

	if (isFailure(hash)) {
		throw new Error("@sdxc/auth needs a runtime whose WebCrypto computes the ID token's digest", {
			cause: hash.error,
		});
	}

	return Base64Url.encode(hash.data.subarray(0, hash.data.length / 2));
}

/**
 * Refuses caller-supplied values for the parameters this class writes itself.
 *
 * @param params - The extra parameters a caller asked to send.
 * @param reserved - The names this class owns.
 * @throws {AuthError} `reserved_parameter` naming the first parameter refused.
 */
function assertUnreserved(params: Record<string, string> | undefined, reserved: string[]): void {
	if (!params) return;

	for (let name of Object.keys(params)) {
		if (!reserved.includes(name)) continue;
		throw new AuthError(`\`${name}\` is set by the login flow and cannot be overridden`, {
			code: AuthErrorCode.ReservedParameter,
		});
	}
}

/** Compares two correlation values in time that depends only on their length. */
function equalTokens(left: string, right: string): boolean {
	if (left.length !== right.length) return false;
	let difference = 0;
	for (let index = 0; index < left.length; index++) {
		difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
	}
	return difference === 0;
}

/** A duration in the seconds `max_age` and `expires_in` travel in. */
function inSeconds(value: number | DurationString): number {
	return typeof value === "string" ? toSeconds(value) : value;
}

/**
 * Builds the profile a `mapProfile` override replaces: the display claims OpenID
 * Connect defines, each answering the same nullability its ID-token accessor does.
 *
 * @param claims - The claim set the flow resolved.
 */
function defaultProfile(claims: JWT.Payload): RelyingParty.Profile {
	let token = new IdToken(claims);
	return {
		name: token.name,
		email: token.email,
		emailVerified: token.emailVerified,
		username: token.username,
		picture: token.picture,
		locale: token.locale,
		timezone: token.timezone,
	};
}

/** The lifetime a request object carries when the client names none. */
const DEFAULT_REQUEST_OBJECT_LIFETIME = "5m";

/** The answer a PAR endpoint gives a pushed request (RFC 9126 §2.2). */
const PUSHED_AUTHORIZATION_RESPONSE_SCHEMA = s.object({
	request_uri: s.string(),
	expires_in: s.number(),
});

/** A request object, explicitly typed (RFC 9101 §4) so no other JWT verifies as one. */
class RequestObject extends JWT {
	static override type = "oauth-authz-req+jwt";
}

/**
 * A confidential OpenID Connect client for a person's browser login. Its three route
 * methods share one transaction, held in the session, so a callback is measured against
 * the `state`, PKCE verifier, `nonce`, and step-up its own login asked for.
 *
 * @template profile - What `mapProfile` produces, carried on the `Grant`.
 * @example
 * let rp = new RelyingParty(issuer, { clientId, clientSecret, redirectUri });
 * let response = await rp.authorize({ request, session }, { returnTo });
 */
export class RelyingParty<profile = RelyingParty.Profile> implements AuthSession.Client {
	#issuer: Issuer;
	#clientId: string;
	#clientSecret: string | null;
	#redirectUri: string;
	#scopes: string[];
	#clientAuth: RelyingParty.ClientAuth;
	#userInfo: RelyingParty.UserInfoMode;
	#authorizationParams: Record<string, string>;
	#tokenParams: Record<string, string>;
	#dpop: DPoP | null;
	#mapProfile: (claims: JWT.Payload, tokens: RelyingParty.GrantedTokens) => profile;
	#subject: ((claims: JWT.Payload) => string) | null;
	#mfa: string[];
	#algorithms: JWK.Algorithm[] | undefined;
	#clockTolerance: number;
	#fallbackReturnTo: string;
	#rateLimit: RelyingParty.RateLimit | null;
	#pushAuthorizationRequests: boolean;
	#requestObject: RelyingParty.RequestObjectOptions | null;

	/**
	 * Binds a client's credentials to one issuer.
	 *
	 * @param issuer - The issuer this client is registered with.
	 * @param options - The client's credentials and its per-step overrides.
	 * @throws {AuthError} `reserved_parameter` when an extra parameter names one
	 *   the flow writes itself.
	 */
	constructor(issuer: Issuer, options: RelyingParty.Options<profile>) {
		assertUnreserved(options.authorizationParams, RESERVED_AUTHORIZATION_PARAMS);
		assertUnreserved(options.tokenParams, RESERVED_TOKEN_PARAMS);

		this.#issuer = issuer;
		this.#clientId = options.clientId;
		this.#clientSecret = options.clientSecret ?? null;
		this.#redirectUri = options.redirectUri?.toString() ?? "";
		this.#scopes = options.scopes ?? DEFAULT_SCOPES;
		this.#clientAuth = options.clientAuth ?? "client_secret_post";
		this.#userInfo = options.userInfo ?? "never";
		this.#authorizationParams = options.authorizationParams ?? {};
		this.#tokenParams = options.tokenParams ?? {};
		this.#dpop = options.dpop ?? null;
		this.#mapProfile =
			options.mapProfile ?? ((claims) => defaultProfile(claims) as RelyingParty.Profile & profile);
		this.#subject = options.subject ?? null;
		this.#mfa = options.mfa ?? DEFAULT_MFA_VALUES;
		this.#algorithms = options.algorithms;
		this.#clockTolerance = options.clockTolerance ?? DEFAULT_CLOCK_TOLERANCE_SECONDS;
		this.#fallbackReturnTo = options.fallbackReturnTo ?? DEFAULT_RETURN_TO;
		this.#rateLimit = options.rateLimit ?? null;
		this.#pushAuthorizationRequests = options.pushAuthorizationRequests ?? false;
		this.#requestObject = options.requestObject ?? null;
	}

	/**
	 * The provider this client is registered with, so a collaborator verifying a token
	 * or reaching the provider's other endpoints works against the same one.
	 */
	get issuer(): Issuer {
		return this.#issuer;
	}

	/**
	 * Starts a login, spending the browser's budget before the session is touched, so a
	 * refused login leaves it as it was. The session moves to a new id, so a store that serves
	 * recently read entries from a cache, as Workers KV does, gives the callback this login.
	 *
	 * @param ctx - The request and the session store the login is written to.
	 * @param options - Where to return to, and what to ask the issuer for.
	 * @returns The `303` redirect to the authorization endpoint.
	 * @throws {Response} `429` with `Retry-After` when the calling browser's login
	 *   budget is spent, for the caller to answer the request with.
	 * @throws {AuthError} `endpoint_unsupported` when the issuer publishes no
	 *   authorization endpoint, or no PAR endpoint for a client that pushes,
	 *   `authorization_failed` when the PAR endpoint refuses the request, and
	 *   `reserved_parameter` for an extra parameter the flow writes itself.
	 * @example
	 * let response = await rp.authorize({ request, session }, { returnTo });
	 */
	async authorize(
		ctx: RelyingParty.Context,
		options: RelyingParty.AuthorizeOptions = {},
	): Promise<Response> {
		assertUnreserved(options.authorizationParams, RESERVED_AUTHORIZATION_PARAMS);

		await this.#spend(ctx.request);

		let endpoint = await this.#issuer.authorizationEndpoint();

		let state = correlationToken();
		let nonce = correlationToken();
		let codeVerifier = correlationToken();
		let acrValues = options.acrValues ?? null;
		let maxAge = options.maxAge === undefined ? null : inSeconds(options.maxAge);

		let transaction: RelyingParty.Transaction = {
			state,
			codeVerifier,
			nonce,
			returnTo: Location.safe(options.returnTo, {
				origin: new URL(ctx.request.url).origin,
				fallback: this.#fallbackReturnTo,
			}).toString(),
			acrValues,
			maxAge,
		};

		ctx.session.regenerateId?.();
		ctx.session.set(TRANSACTION_SESSION_KEY, transaction);

		let params = new URLSearchParams();
		params.set("response_type", "code");
		params.set("client_id", this.#clientId);
		params.set("redirect_uri", this.#redirectUri);
		params.set("scope", (options.scopes ?? this.#scopes).join(" "));
		params.set("state", state);
		params.set("nonce", nonce);
		params.set("code_challenge", await deriveChallenge(codeVerifier));
		params.set("code_challenge_method", "S256");

		if (acrValues && acrValues.length > 0) params.set("acr_values", acrValues.join(" "));
		if (maxAge !== null) params.set("max_age", String(maxAge));
		if (options.prompt) params.set("prompt", options.prompt);

		for (let [name, value] of Object.entries({
			...this.#authorizationParams,
			...options.authorizationParams,
		})) {
			params.set(name, value);
		}

		if (this.#requestObject) {
			let request = await this.#signRequestObject(params, this.#requestObject);
			params = new URLSearchParams({ client_id: this.#clientId, request });
		}

		if (this.#pushAuthorizationRequests) {
			let requestUri = await this.#push(params);
			params = new URLSearchParams({ client_id: this.#clientId, request_uri: requestUri });
		}

		let url = new URL(endpoint);
		for (let [name, value] of params) url.searchParams.set(name, value);

		return seeOther(url);
	}

	/**
	 * Finishes a login and signs the request in. The transaction the callback is correlated
	 * against is spent the moment it is read, so one login answers exactly one callback.
	 *
	 * @param ctx - The callback request and the session store the login was written to.
	 * @returns The verified tokens, the subject, the mapped profile, and where to go.
	 * @throws {AuthError} `authorization_failed`, `issuer_mismatch`, `missing_transaction`,
	 *   `state_mismatch`, `missing_code`, `token_request_failed`,
	 *   `missing_id_token`, `invalid_token`, `nonce_mismatch`, `at_hash_mismatch`,
	 *   `acr_not_satisfied`, `max_age_not_satisfied`, or `user_info_failed`.
	 * @example
	 * let grant = await rp.callback({ request, session });
	 * return redirect(grant.returnTo);
	 */
	async callback(ctx: RelyingParty.Context): Promise<RelyingParty.Grant<profile>> {
		let transaction = this.#takeTransaction(ctx.session);
		let params = this.#readCallback(new URL(ctx.request.url).searchParams);

		await this.#assertResponseIssuer(params.iss);

		if (params.error) {
			throw new AuthError(`The issuer refused the authorization request: ${params.error}`, {
				code: AuthErrorCode.AuthorizationFailed,
				providerError: params.error,
				providerErrorDescription: params.error_description,
			});
		}

		if (!transaction) {
			throw new AuthError("The session holds no login transaction for this callback", {
				code: AuthErrorCode.MissingTransaction,
			});
		}

		if (!params.state || !equalTokens(params.state, transaction.state)) {
			throw new AuthError("The callback's `state` does not match the login it answers", {
				code: AuthErrorCode.StateMismatch,
			});
		}

		if (!params.code) {
			throw new AuthError("The callback carried neither a code nor an error", {
				code: AuthErrorCode.MissingCode,
			});
		}

		let response = await this.#requestToken(
			new URLSearchParams({
				grant_type: "authorization_code",
				code: params.code,
				redirect_uri: this.#redirectUri,
				code_verifier: transaction.codeVerifier,
			}),
		);

		if (!response.id_token) {
			throw new AuthError("The token response carried no ID token", {
				code: AuthErrorCode.MissingIdToken,
			});
		}

		let idToken = await this.#verifyIdToken(response.id_token, {
			nonce: transaction.nonce,
			accessToken: response.access_token,
		});

		this.#assertStepUp(idToken, transaction);

		let accessToken = AccessToken.tryDecode(response.access_token);
		let refreshToken = response.refresh_token ?? null;
		let expiresAt =
			response.expires_in === undefined
				? null
				: Math.floor(Date.now() / MS_PER_SECOND) + response.expires_in;

		let claims = await this.#resolveClaims(idToken, response.access_token);

		ctx.session.regenerateId?.();
		AuthSession.write(ctx.session, {
			idToken: response.id_token,
			accessToken: response.access_token,
			refreshToken,
			expiresAt,
		});

		return {
			idToken,
			accessToken,
			accessTokenRaw: response.access_token,
			expiresAt,
			refreshToken,
			returnTo: transaction.returnTo,
			subject: this.#subject ? this.#subject(claims) : idToken.subject,
			claims,
			profile: this.#mapProfile(claims, {
				idToken,
				accessToken,
				accessTokenRaw: response.access_token,
				refreshToken,
			}),
		};
	}

	/**
	 * Ends the login: drops this package's session state and hands the browser to
	 * the issuer, whose own session the `id_token_hint` identifies.
	 *
	 * @param ctx - The logout request and the session store the login lives in.
	 * @param options - Where to come back to once the issuer has signed the person out.
	 * @returns The `303` redirect to the end-session endpoint.
	 * @throws {AuthError} `endpoint_unsupported` when the issuer publishes no
	 *   end-session endpoint.
	 * @example
	 * let response = await rp.endSession({ request, session }, { returnTo: "/" });
	 */
	endSession(
		ctx: RelyingParty.Context,
		options?: RelyingParty.EndSessionOptions & { redirect?: true },
	): Promise<Response>;
	/**
	 * Ends the login and hands back the URL, for a caller that answers the request
	 * with a form, a page, or a redirect of its own.
	 *
	 * @param ctx - The logout request and the session store the login lives in.
	 * @param options - Where to come back to, with `redirect` set to `false`.
	 * @returns The end-session URL the browser has to reach.
	 */
	endSession(
		ctx: RelyingParty.Context,
		options: RelyingParty.EndSessionOptions & { redirect: false },
	): Promise<URL>;
	async endSession(
		ctx: RelyingParty.Context,
		options: RelyingParty.EndSessionOptions = {},
	): Promise<Response | URL> {
		let endpoint = await this.#issuer.endSessionEndpoint();
		let origin = new URL(ctx.request.url).origin;

		let auth = AuthSession.from(ctx.session);
		let hint = auth?.tokens.idToken ?? null;

		auth?.clear();
		ctx.session.unset(TRANSACTION_SESSION_KEY);
		ctx.session.regenerateId?.(true);

		let returnTo = Location.safe(options.returnTo, {
			origin,
			fallback: this.#fallbackReturnTo,
		});

		let url = new URL(endpoint);
		url.searchParams.set("client_id", this.#clientId);
		if (hint) url.searchParams.set("id_token_hint", hint);
		url.searchParams.set(
			"post_logout_redirect_uri",
			new URL(returnTo.toString(), origin).toString(),
		);

		if (options.redirect === false) return url;
		return seeOther(url);
	}

	/**
	 * Verifies an ID token an app obtained outside the redirect flow — a native client,
	 * an IdP-initiated sign-in, a fixture. Runs every check the callback runs against the
	 * token itself, with this relying party's client id, algorithms, and skew.
	 *
	 * @param raw - The compact-serialized ID token.
	 * @returns The verified token.
	 * @throws {AuthError} `invalid_token` when any check on it fails.
	 * @example
	 * let idToken = await rp.verifyIdToken(request.headers.get("x-id-token")!);
	 */
	verifyIdToken(raw: string): Promise<IdToken> {
		return this.#verifyIdToken(raw, {});
	}

	/**
	 * Spends a refresh token on a renewed access token, verifying any ID token the
	 * response repeats before handing it back to be stored.
	 *
	 * @param refreshToken - The refresh token held in the session.
	 * @returns The renewed token set, where an omitted token keeps the stored one.
	 * @throws {AuthError} `token_request_failed` when the issuer refuses the grant,
	 *   `invalid_token` when a reissued ID token fails verification.
	 */
	async exchangeRefreshToken(refreshToken: string): Promise<AuthSession.Refreshed> {
		let response = await this.#requestToken(
			new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
		);

		if (response.id_token) {
			await this.#verifyIdToken(response.id_token, {});
		}

		return {
			idToken: response.id_token ?? null,
			accessToken: response.access_token,
			refreshToken: response.refresh_token ?? null,
			expiresAt:
				response.expires_in === undefined
					? null
					: Math.floor(Date.now() / MS_PER_SECOND) + response.expires_in,
		};
	}

	/**
	 * Surrenders a token at the issuer's revocation endpoint, per RFC 7009, so a
	 * token an app is done with stops being accepted at the provider rather than
	 * merely being forgotten locally.
	 *
	 * @param token - The access or refresh token to surrender.
	 * @param options - What kind of token it is, when the issuer benefits from
	 *   being told.
	 * @returns Nothing — RFC 7009 defines no response body for a successful revoke.
	 * @throws {AuthError} `endpoint_unsupported` when the issuer publishes no
	 *   revocation endpoint, `revocation_failed` when it refuses the request.
	 * @example
	 * await rp.revoke(refreshToken, { tokenTypeHint: "refresh_token" });
	 */
	async revoke(token: string, options?: RelyingParty.RevokeOptions): Promise<void> {
		let endpoint = await this.#issuer.revocationEndpoint();

		let body = new URLSearchParams({ token });
		if (options?.tokenTypeHint) body.set("token_type_hint", options.tokenTypeHint);

		let headers = new Headers({
			"content-type": "application/x-www-form-urlencoded",
			accept: "application/json",
		});

		this.#authenticate(headers, body);

		let response = await fetch(endpoint, { method: "POST", headers, body });

		if (!response.ok) {
			throw new AuthError(`The revocation endpoint refused the request with ${response.status}`, {
				code: AuthErrorCode.RevocationFailed,
			});
		}
	}

	/**
	 * Whether the provider reported that more than one factor took part.
	 *
	 * Tests the configured values against `amr` and then `acr`, because a provider
	 * populates one or the other and the two carry the same answer.
	 *
	 * @param idToken - The ID token the login produced.
	 * @example
	 * if (!rp.mfa(auth.idToken)) throw redirect(href("/confirm-2fa"));
	 */
	mfa(idToken: IdToken): boolean {
		if (idToken.amr.some((method) => this.#mfa.includes(method))) return true;
		let acr = idToken.acr;
		return acr !== null && this.#mfa.includes(acr);
	}

	/**
	 * Brings a session whose token set has reached its end forward, separating the two
	 * answers a refusal can carry: the provider declining the refresh token ends the
	 * session, while a set that carried none to present was never renewable, and stays
	 * signed in on claims verified when it was written.
	 *
	 * @param auth - The request's session, whose stored set has reached its end.
	 * @returns `null` where the request goes on signed in, with a renewed set or with the
	 *   one it arrived carrying, and the refusal otherwise, the session already cleared.
	 * @throws When the renewal failed for a reason outside the protocol, so an environment
	 *   fault reaches the app rather than being read as a session that is over.
	 * @example
	 * if (auth.expired && (await rp.renew(auth))) return unauthorized();
	 */
	async renew(auth: AuthSession): Promise<AuthError | null> {
		let renewed = await wrap(() => auth.refresh(this));
		if (!isFailure(renewed)) return null;
		if (AuthError.is(renewed.error, AuthErrorCode.MissingRefreshToken)) return null;
		if (!(renewed.error instanceof AuthError)) throw renewed.error;

		auth.clear();
		return renewed.error;
	}

	/**
	 * Spends one unit of the calling browser's budget for starting a login. A backend that
	 * cannot answer lets the attempt through, so people keep signing in through a limiter
	 * outage, and the issuer enforces its own limit on every request it sees.
	 *
	 * @param request - The request the login starts from.
	 * @throws {Response} `429` carrying `Retry-After` and the quota fields, for the
	 *   caller to answer the request with.
	 */
	async #spend(request: Request): Promise<void> {
		if (!this.#rateLimit) return;

		let { adapter, key } = this.#rateLimit;
		let result = await adapter.consume(`${RATE_LIMIT_PREFIX}:${await key(request)}`);
		if (isFailure(result)) return;
		if (result.data.allowed) return;

		throw tooManyRequests(result.data, adapter, RATE_LIMITED_BODY, {
			headers: { "content-type": "text/plain; charset=utf-8" },
		});
	}

	/**
	 * Holds an authorization response to the issuer this client sent the browser to
	 * (RFC 9207), so only a response that server produced reaches the token endpoint, which
	 * defeats the mix-up attack. `iss` compares as an exact string with the published `issuer`.
	 *
	 * @param iss - The response's `iss`, if it carried one.
	 * @throws {AuthError} `issuer_mismatch` when `iss` names another issuer, or is absent
	 *   from a response whose issuer advertises `authorization_response_iss_parameter_supported`.
	 */
	async #assertResponseIssuer(iss: string | undefined): Promise<void> {
		let metadata = await this.#issuer.metadata();

		if (iss === undefined) {
			if (!metadata.authorization_response_iss_parameter_supported) return;
			throw new AuthError("The authorization response carried no `iss` its issuer promised", {
				code: AuthErrorCode.IssuerMismatch,
			});
		}

		if (iss !== metadata.issuer) {
			throw new AuthError("The authorization response's `iss` names another issuer", {
				code: AuthErrorCode.IssuerMismatch,
			});
		}
	}

	/**
	 * Reads the callback's query string, which arrives from the browser.
	 *
	 * @param searchParams - The callback URL's parameters.
	 * @returns The parameters OAuth defines for the response, of which a response
	 *   carries at least one.
	 * @throws {AuthError} `authorization_failed` when the query string holds none of
	 *   them readably, so an operator reads the shape of what arrived rather than a
	 *   correlation failure standing in for it.
	 */
	#readCallback(searchParams: URLSearchParams): s.InferOutput<typeof CALLBACK_SCHEMA> {
		let parsed = s.parseSafe(CALLBACK_SCHEMA, Object.fromEntries(searchParams));

		if (parsed.success && (parsed.value.code || parsed.value.state || parsed.value.error)) {
			return parsed.value;
		}

		throw new AuthError("The callback's query string is not an authorization response", {
			code: AuthErrorCode.AuthorizationFailed,
			cause: parsed.success ? undefined : parsed.issues,
		});
	}

	/**
	 * Reads the transaction and spends it in the same step, so each login is
	 * answerable by exactly one callback.
	 *
	 * @param session - The request's session store.
	 * @returns The transaction, or `null` when the session holds none.
	 */
	#takeTransaction(session: AuthSession.Store): RelyingParty.Transaction | null {
		let stored = session.get(TRANSACTION_SESSION_KEY);
		session.unset(TRANSACTION_SESSION_KEY);
		if (stored === undefined) return null;

		let parsed = s.parseSafe(TRANSACTION_SCHEMA, stored);
		return parsed.success ? parsed.value : null;
	}

	/**
	 * Adds the client's credentials to a direct request, the same way at the token,
	 * revocation and PAR endpoints (RFC 9126 §2).
	 *
	 * @param headers - The request's headers, which carry `Basic` credentials.
	 * @param body - The request's form, which carries `client_secret_post` credentials.
	 */
	#authenticate(headers: Headers, body: URLSearchParams): void {
		if (this.#clientAuth === "client_secret_basic") {
			let credentials = `${encodeURIComponent(this.#clientId)}:${encodeURIComponent(this.#clientSecret ?? "")}`;
			headers.set("authorization", `Basic ${Base64.encode(credentials)}`);
		} else {
			body.set("client_id", this.#clientId);
			if (this.#clientSecret) body.set("client_secret", this.#clientSecret);
		}
	}

	/**
	 * Signs a login's authorization parameters into a request object (RFC 9101) the
	 * issuer verifies with the client's registered keys; `iss` is the client and `aud`
	 * the issuer's identifier.
	 *
	 * @param params - Every authorization parameter the login carries.
	 * @param options - The algorithm, keys, and lifetime to sign with.
	 * @returns The compact JWS to send as `request`.
	 */
	async #signRequestObject(
		params: URLSearchParams,
		options: RelyingParty.RequestObjectOptions,
	): Promise<string> {
		let token = new RequestObject({
			...Object.fromEntries(params),
			iss: this.#clientId,
			aud: await this.#issuer.identifier(),
			iat: "0s",
			exp: options.lifetime ?? DEFAULT_REQUEST_OBJECT_LIFETIME,
			jti: correlationToken(),
		});
		return token.sign(options.algorithm, options.keys);
	}

	/**
	 * Pushes the authorization request to the issuer's PAR endpoint (RFC 9126) with the
	 * client's credentials, so the browser carries only `client_id` and the reference.
	 * `client_id` stays in the form beside `Basic` credentials, as §2.1 requires it.
	 *
	 * @param params - The authorization parameters, or `client_id` and a `request` object.
	 * @returns The one-time `request_uri` to redirect with.
	 * @throws {AuthError} `endpoint_unsupported` when the issuer advertises no PAR
	 *   endpoint, `authorization_failed` when it refuses the request or answers unusably.
	 */
	async #push(params: URLSearchParams): Promise<string> {
		let endpoint = await this.#issuer.pushedAuthorizationRequestEndpoint();

		let body = new URLSearchParams(params);
		let headers = new Headers({
			"content-type": "application/x-www-form-urlencoded",
			accept: "application/json",
		});
		this.#authenticate(headers, body);

		let response = await fetch(endpoint, { method: "POST", headers, body });
		let answer = await wrap(() => response.json() as Promise<unknown>);

		if (!response.ok) {
			let refusal = isFailure(answer) ? null : s.parseSafe(TOKEN_ERROR_SCHEMA, answer.data);
			throw new AuthError(`The PAR endpoint refused the request with ${response.status}`, {
				code: AuthErrorCode.AuthorizationFailed,
				providerError: refusal?.success ? refusal.value.error : undefined,
				providerErrorDescription: refusal?.success ? refusal.value.error_description : undefined,
			});
		}

		let parsed = isFailure(answer)
			? null
			: s.parseSafe(PUSHED_AUTHORIZATION_RESPONSE_SCHEMA, answer.data);
		if (!parsed?.success) {
			throw new AuthError("The PAR endpoint answered without a request_uri", {
				code: AuthErrorCode.AuthorizationFailed,
			});
		}

		return parsed.value.request_uri;
	}

	/**
	 * Presents the client's credentials at the token endpoint and reads the answer.
	 *
	 * @param body - The grant-specific parameters.
	 * @returns The validated token response.
	 * @throws {AuthError} `endpoint_unsupported` when the issuer advertises no token
	 *   endpoint, `token_request_failed` when it refuses the grant, declares a media
	 *   type other than JSON, or answers something other than a token response.
	 */
	async #requestToken(body: URLSearchParams): Promise<s.InferOutput<typeof TOKEN_RESPONSE_SCHEMA>> {
		let endpoint = await this.#issuer.tokenEndpoint();

		for (let [name, value] of Object.entries(this.#tokenParams)) body.set(name, value);

		let headers = new Headers({
			"content-type": "application/x-www-form-urlencoded",
			accept: "application/json",
		});

		this.#authenticate(headers, body);

		let response =
			this.#dpop === null
				? await fetch(endpoint, { method: "POST", headers, body })
				: await this.#dpop.fetch(endpoint, { method: "POST", headers, body });

		let mediaType = nonJsonMediaType(response);

		if (mediaType !== null) {
			throw new AuthError(`The token endpoint answered with ${mediaType} instead of JSON`, {
				code: AuthErrorCode.TokenRequestFailed,
			});
		}

		let answer = await wrap(() => response.json() as Promise<unknown>);

		if (isFailure(answer)) {
			throw new AuthError("The token endpoint answered with something other than JSON", {
				code: AuthErrorCode.TokenRequestFailed,
				cause: answer.error,
			});
		}

		if (!response.ok) {
			let refusal = s.parseSafe(TOKEN_ERROR_SCHEMA, answer.data);
			throw new AuthError(`The token endpoint refused the grant with ${response.status}`, {
				code: AuthErrorCode.TokenRequestFailed,
				providerError: refusal.success ? refusal.value.error : undefined,
				providerErrorDescription: refusal.success ? refusal.value.error_description : undefined,
			});
		}

		let parsed = s.parseSafe(TOKEN_RESPONSE_SCHEMA, answer.data);
		if (!parsed.success) {
			throw new AuthError("The token endpoint's response is missing an access token", {
				code: AuthErrorCode.TokenRequestFailed,
			});
		}

		return parsed.value;
	}

	/**
	 * Puts an ID token through the issuer's verification, then the bindings only this
	 * flow knows: the `nonce` the transaction held, and the access token an `at_hash`
	 * commits to.
	 *
	 * @param raw - The compact-serialized ID token.
	 * @param bindings - The transaction's `nonce` and the access token beside this one.
	 * @returns The verified token.
	 * @throws {AuthError} `invalid_token`, `nonce_mismatch`, or `at_hash_mismatch`.
	 */
	async #verifyIdToken(
		raw: string,
		bindings: { nonce?: string; accessToken?: string },
	): Promise<IdToken> {
		let idToken = await this.#issuer.verifyIdToken(raw, {
			audience: this.#clientId,
			algorithms: this.#algorithms,
			clockTolerance: this.#clockTolerance,
		});

		if (bindings.nonce !== undefined) {
			let nonce = idToken.nonce;
			if (!nonce || !equalTokens(nonce, bindings.nonce)) {
				throw new AuthError("The ID token's `nonce` does not match the login it answers", {
					code: AuthErrorCode.NonceMismatch,
				});
			}
		}

		let atHash = idToken.atHash;
		if (bindings.accessToken !== undefined && atHash) {
			let alg = headerAlgorithm(raw);
			let digest = alg === null ? undefined : AT_HASH_DIGESTS[alg];

			if (!digest) {
				throw new AuthError(`The ID token's \`at_hash\` cannot be checked for alg ${alg}`, {
					code: AuthErrorCode.InvalidToken,
				});
			}

			let expected = await computeAtHash(bindings.accessToken, digest);
			if (!equalTokens(atHash, expected)) {
				throw new AuthError("The ID token's `at_hash` names a different access token", {
					code: AuthErrorCode.AtHashMismatch,
				});
			}
		}

		return idToken;
	}

	/**
	 * Holds the response to what the request asked for. A provider is free to answer
	 * a step-up request with a token carrying none of the claims it asked for, so the
	 * request stops here with the reason an app can act on.
	 *
	 * @param idToken - The verified ID token.
	 * @param transaction - The login the token answers, carrying what was asked.
	 * @throws {AuthError} `acr_not_satisfied` when no requested authentication
	 *   context came back, `max_age_not_satisfied` when `auth_time` is absent or
	 *   older than the window.
	 */
	#assertStepUp(idToken: IdToken, transaction: RelyingParty.Transaction): void {
		let acrValues = transaction.acrValues;

		if (acrValues && acrValues.length > 0) {
			let acr = idToken.acr;
			let satisfied =
				(acr !== null && acrValues.includes(acr)) ||
				idToken.amr.some((method) => acrValues.includes(method));

			if (!satisfied) {
				throw new AuthError(
					`The ID token reports no authentication context among ${acrValues.join(" ")}`,
					{ code: AuthErrorCode.AcrNotSatisfied },
				);
			}
		}

		if (transaction.maxAge === null) return;

		let authTime = idToken.authTime;
		if (!authTime) {
			throw new AuthError("The ID token carries no `auth_time` for the requested `max_age`", {
				code: AuthErrorCode.MaxAgeNotSatisfied,
			});
		}

		let age = (Date.now() - authTime.getTime()) / MS_PER_SECOND;
		if (age > transaction.maxAge + this.#clockTolerance) {
			throw new AuthError("The person authenticated longer ago than the requested `max_age`", {
				code: AuthErrorCode.MaxAgeNotSatisfied,
			});
		}
	}

	/**
	 * Resolves the claim set a profile is built from: the verified ID token, plus a userinfo
	 * round-trip where `"when-missing"` finds a display claim absent, whose answer OpenID
	 * Connect Core §5.3.2 binds to the login by its `sub`.
	 *
	 * @param idToken - The verified ID token.
	 * @param accessToken - The access token to present at the userinfo endpoint.
	 * @returns The ID token's claims, with any userinfo claims layered over them.
	 * @throws {AuthError} `endpoint_unsupported`, `user_info_failed` when the
	 *   userinfo endpoint declares a media type other than JSON or answers unusably,
	 *   `invalid_token` when its `sub` names someone else.
	 */
	async #resolveClaims(idToken: IdToken, accessToken: string): Promise<JWT.Payload> {
		if (this.#userInfo === "never") return idToken.payload;

		if (this.#userInfo === "when-missing") {
			let complete = PROFILE_CLAIMS.every((claim) => idToken.payload[claim] !== undefined);
			if (complete) return idToken.payload;
		}

		let endpoint = await this.#issuer.userInfoEndpoint();
		let response =
			this.#dpop === null
				? await fetch(endpoint, {
						headers: { authorization: `Bearer ${accessToken}`, accept: "application/json" },
					})
				: await this.#dpop.fetch(endpoint, {
						accessToken,
						headers: { accept: "application/json" },
					});

		let mediaType = nonJsonMediaType(response);

		if (mediaType !== null) {
			throw new AuthError(`The userinfo endpoint answered with ${mediaType} instead of JSON`, {
				code: AuthErrorCode.UserInfoFailed,
			});
		}

		let claims = await wrap(() => response.json() as Promise<unknown>);

		if (isFailure(claims)) {
			throw new AuthError("The userinfo endpoint answered with something other than JSON", {
				code: AuthErrorCode.UserInfoFailed,
				cause: claims.error,
			});
		}

		if (!response.ok) {
			throw new AuthError(`The userinfo endpoint answered ${response.status}`, {
				code: AuthErrorCode.UserInfoFailed,
			});
		}

		let parsed = s.parseSafe(USER_INFO_SCHEMA, claims.data);
		if (!parsed.success) {
			throw new AuthError("The userinfo response carries no `sub` to bind it to the login", {
				code: AuthErrorCode.InvalidToken,
			});
		}

		if (parsed.value.sub !== idToken.subject) {
			throw new AuthError("The userinfo response names a different subject than the ID token", {
				code: AuthErrorCode.InvalidToken,
			});
		}

		return { ...idToken.payload, ...parsed.value };
	}
}

export namespace RelyingParty {
	/**
	 * What the three route methods read: the request, whose URL names the origin every
	 * `returnTo` is held to and whose edge headers name the browser a budget counts, and
	 * the session store the login transaction and the token set live in between requests.
	 */
	export interface Context {
		/** The request the route received. */
		readonly request: Request;
		/** The store a session middleware, or an app's own layer, holds for this browser. */
		readonly session: AuthSession.Store;
	}

	/** How the client presents its secret at the token endpoint. */
	export type ClientAuth = "client_secret_post" | "client_secret_basic";

	/**
	 * When the flow spends a round-trip on the userinfo endpoint. `"when-missing"`
	 * spends it whenever the ID token withholds any display claim, so a claim an app
	 * authorizes on arrives whole rather than empty.
	 */
	export type UserInfoMode = "never" | "always" | "when-missing";

	/** The values `prompt` takes, per OpenID Connect Core §3.1.2.1. */
	export type Prompt = "none" | "login" | "consent" | "select_account" | (string & {});

	/** Which kind of token is being surrendered, per RFC 7009 §2.1 — advisory only, since a provider still accepts either without it. */
	export type TokenTypeHint = "access_token" | "refresh_token";

	/** What `revoke` is told about the token it is surrendering. */
	export interface RevokeOptions {
		/** The kind of token being revoked, when the issuer benefits from being told. */
		tokenTypeHint?: TokenTypeHint;
	}

	/** The display claims a login resolves when the app maps no profile of its own. */
	export interface Profile {
		/** The person's display name, sent with the `profile` scope. */
		name: string | null;
		/** The person's email address, sent with the `email` scope. */
		email: string | null;
		/** Whether the provider vouches for the email address. */
		emailVerified: boolean;
		/** The `preferred_username` claim, display-only and mutable at the provider. */
		username: string | null;
		/** The avatar the provider publishes, as the string it publishes it as. */
		picture: string | null;
		/** The language they prefer (`locale`), when the provider says. */
		locale: string | null;
		/** The time zone they keep (`zoneinfo`), when the provider says. */
		timezone: string | null;
	}

	/** The tokens a `mapProfile` override is handed alongside the claims. */
	export interface GrantedTokens {
		/** The verified ID token. */
		idToken: IdToken;
		/**
		 * The access token the grant issued, decoded as a JWT, or `null` when the
		 * issuer answered one with no such shape — the common case for a
		 * third-party provider's access token, which OAuth2 leaves opaque.
		 */
		accessToken: AccessToken | null;
		/** The access token exactly as the issuer answered it, whatever its shape. */
		accessTokenRaw: string;
		/** The refresh token, when the grant included one. */
		refreshToken: string | null;
	}

	/** The budget a login start is counted against, and what it is counted per. */
	export interface RateLimit {
		/** Backend that counts the attempts and owns the policy. */
		adapter: Adapter;
		/**
		 * What one budget belongs to, derived from the request that starts the login —
		 * the connecting address on a platform that reports one, a tenant, a submitted
		 * username. Required, because the wrong answer either lets one caller spend
		 * another's budget or collapses every caller into a single one.
		 */
		key: (request: Request) => string | Promise<string>;
	}

	/** A client's credentials and the overrides that shape each step of its flow. */
	export interface Options<profile = Profile> {
		/** The client identifier registered with the issuer. */
		clientId: string;
		/** The client secret, for a confidential client. */
		clientSecret?: string;
		/**
		 * The callback URL registered with the issuer, sent on both legs of the flow.
		 * Only `authorize()` and `callback()` read it, so a client built for `revoke()`
		 * alone may leave it out.
		 */
		redirectUri?: string | URL;
		/**
		 * The scopes a login asks for.
		 *
		 * @default ["openid", "profile", "email"]
		 */
		scopes?: string[];
		/**
		 * How the secret is presented at the token endpoint.
		 *
		 * @default "client_secret_post"
		 */
		clientAuth?: ClientAuth;
		/**
		 * When claims are read from the userinfo endpoint. The default leans on the
		 * verified ID token, which a login already holds. `"when-missing"` reaches for
		 * userinfo unless the ID token carries every display claim.
		 *
		 * @default "never"
		 */
		userInfo?: UserInfoMode;
		/** Extra authorization parameters, sent on every login this client starts. */
		authorizationParams?: Record<string, string>;
		/** Extra token parameters, sent on every grant this client requests. */
		tokenParams?: Record<string, string>;
		/**
		 * The key this client's tokens are bound to (RFC 9449): every code exchange and
		 * refresh carries a proof it signs, and the userinfo call presents the token through
		 * it. Store its `serialized` form so a refresh still proves the same key.
		 */
		dpop?: DPoP;
		/**
		 * Builds the profile carried on the `Grant`.
		 *
		 * The subject is resolved separately, which keeps a mutable claim such as
		 * `email` out of the value an app recognizes an account by.
		 *
		 * @param claims - The resolved claim set.
		 * @param tokens - The tokens the grant issued.
		 */
		mapProfile?: (claims: JWT.Payload, tokens: GrantedTokens) => profile;
		/**
		 * Resolves the identity anchor from the claim set, for an issuer whose stable
		 * identifier lives in a claim other than `sub`.
		 *
		 * @param claims - The resolved claim set.
		 */
		subject?: (claims: JWT.Payload) => string;
		/**
		 * The `amr` and `acr` values that count as more than one factor.
		 *
		 * @default ["mfa"]
		 */
		mfa?: string[];
		/** The signature algorithms an ID token from this issuer may be signed with. */
		algorithms?: JWK.Algorithm[];
		/**
		 * Seconds of clock skew tolerated on the lifetime claims and on `max_age`.
		 *
		 * @default 60
		 */
		clockTolerance?: number;
		/**
		 * Where a login returns to when the caller named nothing, or named something
		 * that resolves off this app's origin.
		 *
		 * @default "/"
		 */
		fallbackReturnTo?: string;
		/**
		 * The budget every login start is counted against, which is what keeps a scripted
		 * flood of login redirects off the issuer. Configuring one makes `authorize` throw
		 * a `429` response.
		 */
		rateLimit?: RateLimit;
		/**
		 * Pushes every login's authorization request to the issuer's PAR endpoint
		 * (RFC 9126), read from its metadata, and redirects the browser with only
		 * `client_id` and the one-time `request_uri` it answers.
		 *
		 * @default false
		 */
		pushAuthorizationRequests?: boolean;
		/**
		 * Signs every login's authorization parameters into a request object (RFC 9101),
		 * sent as `request` beside `client_id`, or pushed when `pushAuthorizationRequests`
		 * is on. The issuer verifies it with the public keys the client registered.
		 */
		requestObject?: RequestObjectOptions;
	}

	/** How a client signs its request objects. */
	export interface RequestObjectOptions {
		/** The JWS algorithm to sign with; the first of `keys` generated for it signs. */
		algorithm: JWK.Algorithm;
		/** The client's private keys, whose public halves the issuer holds. */
		keys: JWK.SigningKey[];
		/**
		 * How long a signed object stays valid, as its `exp`.
		 *
		 * @default "5m"
		 */
		lifetime?: DurationString;
	}

	/** What one login asks the issuer for, beyond the client's standing options. */
	export interface AuthorizeOptions {
		/**
		 * Where to return to once the login finishes, kept when it resolves to this
		 * app's own origin and replaced by the client's fallback otherwise.
		 */
		returnTo?: string | URL | Location | null;
		/** The scopes this login asks for, in place of the client's. */
		scopes?: string[];
		/**
		 * The authentication context classes this login requires, sent as
		 * `acr_values`. The callback refuses a response that reports none of them.
		 */
		acrValues?: string[];
		/**
		 * How recently the person has to have authenticated, sent as `max_age`. A
		 * number counts seconds, the unit the parameter travels in. The callback
		 * refuses a response whose `auth_time` is absent or outside the window.
		 */
		maxAge?: number | DurationString;
		/** What the issuer is asked to do about an existing session, sent as `prompt`. */
		prompt?: Prompt;
		/** Extra authorization parameters, for this login alone. */
		authorizationParams?: Record<string, string>;
	}

	/** Where a logout comes back to, and whether it answers with the redirect. */
	export interface EndSessionOptions {
		/**
		 * Where the issuer sends the browser once it has signed the person out, sent
		 * as `post_logout_redirect_uri` and held to this app's own origin.
		 */
		returnTo?: string | URL | Location | null;
		/**
		 * Whether to answer the request with the redirect.
		 *
		 * @default true
		 */
		redirect?: boolean;
	}

	/** What a completed login produces. */
	export interface Grant<profile = Profile> {
		/** The verified ID token. */
		idToken: IdToken;
		/**
		 * The access token the grant issued, decoded as a JWT, or `null` when the
		 * issuer answered one with no such shape — the common case for a
		 * third-party provider's access token, which OAuth2 leaves opaque.
		 */
		accessToken: AccessToken | null;
		/** The access token exactly as the issuer answered it, whatever its shape. */
		accessTokenRaw: string;
		/**
		 * When the access token stops being accepted, seconds since the epoch, from
		 * the token response's own `expires_in` — the one source of this that holds
		 * for an opaque access token as much as for a JWT one, since a JWT's own
		 * `exp` claim answers the same question only when there is a JWT to read it
		 * from. `null` where the response stated no lifetime.
		 */
		expiresAt: number | null;
		/** The refresh token, when the grant included one. */
		refreshToken: string | null;
		/** Where to send the browser, already held to this app's own origin. */
		returnTo: string;
		/** The identity anchor an app keys its own records on. */
		subject: string;
		/** The claim set the flow resolved, for an app that reads claims directly. */
		claims: JWT.Payload;
		/** The profile the app's own mapping produced. */
		profile: profile;
	}

	/**
	 * A login in flight, held in the session for the one callback that answers it.
	 * Every field is server-written, and every field is compared against the
	 * response before the response is believed.
	 */
	export interface Transaction {
		/** The value the callback has to echo for this login to be its answer. */
		state: string;
		/** The PKCE verifier, presented at the token endpoint to claim the code. */
		codeVerifier: string;
		/** The value the ID token has to carry to belong to this login. */
		nonce: string;
		/** Where the login returns to, already held to this app's own origin. */
		returnTo: string;
		/** The authentication contexts this login required, for the callback to hold. */
		acrValues: string[] | null;
		/** The authentication age this login required, in seconds. */
		maxAge: number | null;
	}
}
