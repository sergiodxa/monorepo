/**
 * What an AI tool may ask for and for how long: its permissions, how long each thing it is given
 * lasts, and the authorization server metadata it reads before it starts. Tools use an issuer of
 * their own, with a scheme, since they compare it with the address they fetched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toMs } from "@sdxc/duration";

import { ISSUER_HOST, WELL_KNOWN } from "~/config/oidc";

/** The `iss` of every token and answer a tool gets. */
export const AGENT_ISSUER = ISSUER_HOST;

/** What a tool may do in an app: look, or look and make changes. The app decides what each covers. */
export const AGENT_SCOPES = ["view", "change"] as const;

/** How far a person lets a tool go; `change` includes `view`. */
export type AgentAccess = (typeof AGENT_SCOPES)[number];

/** How long an access token works, which is also how long a disconnected tool may keep going. */
export const AGENT_TOKEN_TTL = toMs("15 minutes");

/** How long a connection lasts without being used. */
export const AGENT_CONNECTION_TTL = toMs("30 days");

/** How long the page that asks stays answerable. */
export const AGENT_REQUEST_TTL = toMs("10 minutes");

/**
 * How long a replaced refresh token is refused without ending the connection, which covers two
 * copies of one tool renewing at the same moment.
 */
export const AGENT_REUSE_GRACE = toMs("1 minute");

/** The longest name shown for a tool; the rest is cut, since the tool chose it. */
export const AGENT_NAME_MAX_LENGTH = 60;

/** The RFC 8414 document, with only what a tool can use here. */
export const AGENT_METADATA = {
	issuer: AGENT_ISSUER,
	authorization_endpoint: WELL_KNOWN.authorization_endpoint,
	token_endpoint: WELL_KNOWN.token_endpoint,
	revocation_endpoint: WELL_KNOWN.revocation_endpoint,
	jwks_uri: WELL_KNOWN.jwks_uri,
	response_types_supported: ["code"],
	response_modes_supported: ["query"],
	grant_types_supported: ["authorization_code", "refresh_token"],
	code_challenge_methods_supported: ["S256"],
	token_endpoint_auth_methods_supported: ["none"],
	revocation_endpoint_auth_methods_supported: ["none"],
	scopes_supported: [...AGENT_SCOPES, "offline_access"],
	client_id_metadata_document_supported: true,
	authorization_response_iss_parameter_supported: true,
};
