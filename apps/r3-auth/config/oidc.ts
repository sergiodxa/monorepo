/**
 * Static configuration for the OAuth 2.0 / OpenID Connect authorization server.
 * Declares the identity the server presents to relying parties — its own client
 * registration, the issuer, token lifetimes, supported scopes — and builds the public
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toMs } from "@sdxc/duration";
import { JWK } from "@sdxc/jwt";

/** Display name of the authorization server's own OAuth client registration. */
export const AUTH_SERVER_NAME = "Auth by Sergio Xalambrí";

/**
 * Client id of the authorization server's own registration, used when the server
 * signs a person in to its own account area. Frozen: the row already exists in
 * production under this id and relying parties' sessions reference it.
 */
export const AUTH_SERVER_CLIENT_ID = "d12d3901-3cbe-468b-adf5-ac3d3e015728";

/**
 * The `iss` claim written into every ID and access token, and the `issuer`
 * advertised by discovery. Frozen and scheme-less: relying parties compare this
 * exact string, so changing it requires a coordinated client release.
 */
export const ISSUER = "auth.sergiodxa.com";

/**
 * Origin every published endpoint URL is built against, since {@link ISSUER} carries
 * no scheme. Exported for mail: a security notice's link must always name the
 * production server, regardless of which host the triggering request reached.
 */
export const ISSUER_HOST = "https://auth.sergiodxa.com";

/** Lifetime of an issued ID token, in milliseconds for `Date` arithmetic. */
export const ID_TOKEN_TTL = toMs("1 hour");

/** Lifetime of an issued access token, in milliseconds for `Date` arithmetic. */
export const ACCESS_TOKEN_TTL = toMs("1 hour");

/**
 * Lifetime of an authorization code, in milliseconds. Kept at the maximum RFC 6749
 * recommends, since a code is redeemed immediately after the redirect.
 */
export const AUTHZ_CODE_TTL = toMs("10 minutes");

/**
 * Scopes this server understands. `openid` is required by OIDC and carries `sub`,
 * `email` adds the email claims, `profile` adds name, username, picture, language and time zone, and
 * `offline_access` earns the refresh token that renews an access token past its hour.
 */
export const SCOPES_SUPPORTED = ["openid", "email", "profile", "offline_access"] as const;

/** One of the scopes this server accepts on an authorization request. */
export type SupportedScope = (typeof SCOPES_SUPPORTED)[number];

/**
 * The authentication context (`acr`) of a sign-in that proved two steps. An app asks for it
 * with `acr_values=mfa` and finds it in the ID token's `acr` claim.
 */
export const MFA_CONTEXT = "mfa";

/**
 * The public description of how to connect to and use this authorization server,
 * served at both `.well-known` discovery paths. Endpoint URLs double as this
 * server's routing record, so a route move must be reflected here too.
 */
export const WELL_KNOWN = {
	issuer: ISSUER,
	op_policy_uri: new URL("/legal/privacy", ISSUER_HOST),
	op_tos_uri: new URL("/legal/terms", ISSUER_HOST),
	authorization_endpoint: new URL("/authorize", ISSUER_HOST),
	claims_supported: [
		"aud",
		"exp",
		"iat",
		"iss",
		"sub",
		"auth_time",
		"acr",
		"amr",
		"nonce",
		"email",
		"email_verified",
		"name",
		"preferred_username",
		"picture",
		"locale",
		"zoneinfo",
		"sid",
		"act",
		"support_scope",
	],
	acr_values_supported: [MFA_CONTEXT],
	code_challenge_methods_supported: ["S256", "plain"],
	grant_types_supported: ["authorization_code", "refresh_token", "client_credentials"],
	id_token_signing_alg_values_supported: [JWK.Algorithm.ES256],
	jwks_uri: new URL("/.well-known/jwks.json", ISSUER_HOST),
	request_parameter_supported: false,
	request_uri_parameter_supported: false,
	response_modes_supported: ["query", "fragment", "form_post"],
	response_types_supported: ["code"],
	prompt_values_supported: ["none", "login", "consent", "select_account", "create"],
	revocation_endpoint: new URL("/oauth/revoke", ISSUER_HOST),
	revocation_endpoint_auth_methods_supported: ["client_secret_basic"],
	introspection_endpoint: new URL("/oauth/introspect", ISSUER_HOST),
	introspection_endpoint_auth_methods_supported: ["client_secret_basic"],
	scopes_supported: SCOPES_SUPPORTED,
	subject_types_supported: ["public"],
	authorization_response_iss_parameter_supported: true,
	/**
	 * Advertises both methods: the token endpoint accepts client credentials
	 * equally from an HTTP Basic header and from the form body.
	 */
	token_endpoint_auth_methods_supported: ["client_secret_basic", "client_secret_post"],
	token_endpoint: new URL("/oauth/token", ISSUER_HOST),
	userinfo_endpoint: new URL("/userinfo", ISSUER_HOST),
	end_session_endpoint: new URL("/oidc/logout", ISSUER_HOST),
	backchannel_logout_supported: true,
	backchannel_logout_session_supported: true,
	frontchannel_logout_supported: true,
	frontchannel_logout_session_supported: true,
};
